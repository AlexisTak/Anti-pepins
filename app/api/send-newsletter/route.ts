import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { client } from '@/sanity/client';
import nodemailer from 'nodemailer';
import { Redis } from '@upstash/redis';
import { getRequiredEnv, hasRequiredEnv } from '@/lib/env';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Post {
  _id: string;
  title: string;
  slug: { current: string };
  publishedAt: string;
  excerpt?: string;
  mainImage?: { asset?: { url: string } };
  author?: { name: string };
  categories?: Array<{ title: string; slug: { current: string } }>;
}

interface SendResult {
  email: string;
  success: boolean;
  error?: unknown;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const BATCH_SIZE = 20;      // Emails envoyés en parallèle par batch
const BATCH_DELAY_MS = 500; // Délai entre chaque batch pour ménager le SMTP

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://votre-site.com';
const FROM_NAME = process.env.EMAIL_FROM_NAME ?? 'Votre Newsletter';
const FROM_EMAIL = process.env.EMAIL_FROM ?? '';
const WEBHOOK_MAX_AGE_MS = 5 * 60 * 1000;
const IDEMPOTENCY_TTL_SECONDS = 10 * 60;

function isAuthorizedSecret(providedSecret: unknown, expectedSecret: string): boolean {
  if (typeof providedSecret !== 'string') {
    return false;
  }

  const providedBuffer = Buffer.from(providedSecret, 'utf8');
  const expectedBuffer = Buffer.from(expectedSecret, 'utf8');

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

function isAuthorizedSignature(rawBody: string, timestamp: string, signature: string, expectedSecret: string): boolean {
  const expectedSignature = createHmac('sha256', expectedSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  const providedBuffer = Buffer.from(signature, 'utf8');
  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

function isFreshTimestamp(timestamp: string): boolean {
  const parsedTimestamp = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(parsedTimestamp)) {
    return false;
  }

  return Math.abs(Date.now() - parsedTimestamp) <= WEBHOOK_MAX_AGE_MS;
}

let replayRedis: Redis | null = null;

function getReplayRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return null;
  }

  replayRedis ??= new Redis({ url, token });

  return replayRedis;
}

async function reserveIdempotencyKey(key: string): Promise<boolean> {
  const redis = getReplayRedis();
  if (!redis) {
    return false;
  }

  const result = await redis.set(`newsletter:webhook:${key}`, '1', {
    nx: true,
    ex: IDEMPOTENCY_TTL_SECONDS,
  });

  return result === 'OK';
}

// ---------------------------------------------------------------------------
// SMTP transporter (singleton de module — OK car stateless)
// ---------------------------------------------------------------------------

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number.parseInt(process.env.EMAIL_PORT ?? '587', 10),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  pool: true,         // Réutilise les connexions SMTP
  maxConnections: 5,
  maxMessages: 100,
});

// ---------------------------------------------------------------------------
// Sanity — récupération du dernier article
// ---------------------------------------------------------------------------

async function getLatestPost(): Promise<Post | null> {
  try {
    const post = await client.fetch<Post>(`
      *[_type == "post"] | order(publishedAt desc)[0] {
        _id,
        title,
        slug,
        publishedAt,
        "excerpt": pt::text(body)[0..200],
        mainImage { asset->{ url } },
        "author": author->{ name },
        "categories": categories[]->{ title, slug }
      }
    `);
    return post ?? null;
  } catch (err) {
    console.error('[Newsletter] Erreur Sanity:', err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Supabase — abonnés actifs
// ---------------------------------------------------------------------------

async function getActiveSubscribers(): Promise<Array<{ email: string; token: string }>> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from('newsletter_subscriptions')
    .select('email, unsubscribe_token')
    .eq('is_active', true);

  if (error) {
    console.error('[Newsletter] Erreur Supabase:', error);
    return [];
  }

  return (data ?? []).map((row) => ({
    email: row.email,
    token: row.unsubscribe_token,
  }));
}

// ---------------------------------------------------------------------------
// Template email HTML
// ---------------------------------------------------------------------------

function buildHtmlEmail(post: Post, unsubscribeUrl: string): string {
  const postUrl = `${SITE_URL}/blog/${post.slug.current}`;
  const publishedDate = new Date(post.publishedAt).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const categories = post.categories?.map((c) => c.title).join(', ') ?? '';
  const authorName = post.author?.name ?? '';

  const preheader = post.excerpt
    ? post.excerpt.slice(0, 120)
    : `Découvrez notre dernier article : ${post.title}`;
  const excerpt = post.excerpt
    ? `<p style="color:#555;font-size:15px;line-height:1.7;margin:0 0 28px;">${post.excerpt}…</p>`
    : '';
  const imageRow = post.mainImage?.asset?.url
    ? `<tr><td><img src="${post.mainImage.asset.url}" alt="${escapeHtml(post.title)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border-radius:8px 8px 0 0;"></td></tr>`
    : '';
  const categoryBadge = categories
    ? `<p style="margin:0 0 16px;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#6366f1;">${escapeHtml(categories)}</p>`
    : '';
  const authorMeta = authorName
    ? `Par <strong style="color:#6b7280;">${escapeHtml(authorName)}</strong> · `
    : '';

  return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${escapeHtml(post.title)}</title>
  <!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">

  <!-- Préheader invisible -->
  <span style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</span>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 16px;">
    <tr>
      <td align="center">

        <!-- Carte principale -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0"
               style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">

          <!-- Image de couverture -->
          ${imageRow}

          <!-- En-tête de marque -->
          <tr>
            <td style="background:#111827;padding:24px 40px;text-align:center;">
              <p style="margin:0;font-size:13px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">
                ${escapeHtml(FROM_NAME)}
              </p>
            </td>
          </tr>

          <!-- Corps -->
          <tr>
            <td style="padding:40px;">

              <!-- Badge catégorie -->
              ${categoryBadge}

              <!-- Titre -->
              <h1 style="margin:0 0 16px;font-size:26px;font-weight:800;line-height:1.3;color:#111827;">
                ${escapeHtml(post.title)}
              </h1>

              <!-- Méta -->
              <p style="margin:0 0 24px;font-size:13px;color:#9ca3af;">
                ${authorMeta}${publishedDate}
              </p>

              <!-- Séparateur -->
              <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 24px;">

              <!-- Extrait -->
              ${excerpt}

              <!-- CTA -->
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="border-radius:8px;background:#111827;">
                    <a href="${postUrl}"
                       style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;letter-spacing:.3px;border-radius:8px;">
                      Lire l'article &rarr;
                    </a>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Pied de page -->
          <tr>
            <td style="background:#f9fafb;padding:24px 40px;border-top:1px solid #e5e7eb;text-align:center;">
              <p style="margin:0 0 8px;font-size:13px;color:#6b7280;">
                Vous recevez cet email car vous êtes abonné·e à la newsletter de
                <a href="${SITE_URL}" style="color:#6366f1;text-decoration:none;">${escapeHtml(FROM_NAME)}</a>.
              </p>
              <p style="margin:0;font-size:12px;color:#9ca3af;">
                <a href="${unsubscribeUrl}" style="color:#9ca3af;text-decoration:underline;">Se désabonner</a>
              </p>
            </td>
          </tr>

        </table>
        <!-- /Carte principale -->

      </td>
    </tr>
  </table>

</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Template plain-text (accessibilité + filtres anti-spam)
// ---------------------------------------------------------------------------

function buildPlainTextEmail(post: Post, unsubscribeUrl: string): string {
  const postUrl = `${SITE_URL}/blog/${post.slug.current}`;
  const date = new Date(post.publishedAt).toLocaleDateString('fr-FR');
  const authorSuffix = post.author?.name ? ` par ${post.author.name}` : '';
  return [
    `Nouvel article : ${post.title}`,
    `Publié le ${date}${authorSuffix}`,
    '',
    post.excerpt ? `${post.excerpt}…` : '',
    '',
    `Lire l'article : ${postUrl}`,
    '',
    '---',
    `Pour vous désabonner : ${unsubscribeUrl}`,
    `Visiter le site : ${SITE_URL}`,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) chunks.push(arr.slice(i, i + size));
  return chunks;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

export async function POST(request: Request): Promise<NextResponse> {
  const rawBody = await request.text();

  try {
    JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const expectedSecret = process.env.NEWSLETTER_WEBHOOK_SECRET;
  if (!expectedSecret?.trim()) {
    console.error('[Newsletter] NEWSLETTER_WEBHOOK_SECRET manquant: envoi refusé.');
    return NextResponse.json({ error: 'Service indisponible' }, { status: 503 });
  }

  const timestamp = request.headers.get('x-webhook-timestamp');
  const signature = request.headers.get('x-webhook-signature');
  const idempotencyKey = request.headers.get('x-idempotency-key');

  if (!timestamp || !signature || !idempotencyKey) {
    return NextResponse.json({ error: 'En-têtes webhook manquants' }, { status: 401 });
  }

  if (!/^[a-zA-Z0-9_-]{16,120}$/.test(idempotencyKey)) {
    return NextResponse.json({ error: 'Idempotency key invalide' }, { status: 400 });
  }

  if (!isFreshTimestamp(timestamp)) {
    return NextResponse.json({ error: 'Webhook expiré' }, { status: 401 });
  }

  if (!isAuthorizedSignature(rawBody, timestamp, signature, expectedSecret.trim())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  if (!hasRequiredEnv('EMAIL_HOST', 'EMAIL_PORT', 'EMAIL_USER', 'EMAIL_PASS', 'EMAIL_FROM')) {
    console.error('[Newsletter] configuration email incomplète: envoi refusé.');
    return NextResponse.json({ error: 'Service indisponible' }, { status: 503 });
  }

  getRequiredEnv('EMAIL_HOST');
  getRequiredEnv('EMAIL_PORT');
  getRequiredEnv('EMAIL_USER');
  getRequiredEnv('EMAIL_PASS');
  getRequiredEnv('EMAIL_FROM');

  const replayProtected = await reserveIdempotencyKey(idempotencyKey);
  if (!replayProtected) {
    return NextResponse.json({ error: 'Webhook rejoué ou protection anti-rejeu indisponible' }, { status: 409 });
  }

  // 2. Récupération du contenu
  const [latestPost, subscribers] = await Promise.all([
    getLatestPost(),
    getActiveSubscribers(),
  ]);

  if (!latestPost) {
    return NextResponse.json({ error: 'Aucun article trouvé' }, { status: 404 });
  }

  if (subscribers.length === 0) {
    return NextResponse.json(
      { success: true, message: 'Aucun abonné', totalSent: 0 },
      { status: 200 }
    );
  }

  // 3. Envoi par batches
  const results: SendResult[] = [];
  const batches = chunk(subscribers, BATCH_SIZE);

  for (const [i, batch] of batches.entries()) {
    const batchResults = await Promise.all(
      batch.map(async ({ email, token }) => {
        const unsubscribeUrl = `${SITE_URL}/api/newsletter/unsubscribe?token=${token}`;
        try {
          await transporter.sendMail({
            from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
            to: email,
            subject: `📰 ${latestPost.title}`,
            text: buildPlainTextEmail(latestPost, unsubscribeUrl),
            html: buildHtmlEmail(latestPost, unsubscribeUrl),
          });
          return { email, success: true };
        } catch (error) {
          console.error(`[Newsletter] Échec → ${email}:`, error);
          return { email, success: false, error };
        }
      })
    );
    results.push(...batchResults);

    // Pause entre les batches (sauf après le dernier)
    if (i < batches.length - 1) await sleep(BATCH_DELAY_MS);
  }

  const totalSent = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;

  return NextResponse.json(
    { success: true, totalSent, totalSubscribers: subscribers.length, failed },
    { status: 200 }
  );
}