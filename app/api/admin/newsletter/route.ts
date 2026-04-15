import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { jsonResponse, sanitizeInput } from '@/lib/api-helpers';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';

const newsletterSchema = z.object({
  email: z.string().email('Adresse e-mail invalide').max(254, 'Adresse e-mail trop longue'),
});

function getFirstZodIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Données invalides.';
}

export async function GET(): Promise<NextResponse> {
  if (!(await isAdminRequest())) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('newsletter_subscriptions')
    .select('id, email, is_active, subscribed_at, updated_at')
    .order('subscribed_at', { ascending: false })
    .limit(200);

  if (error) {
    console.error('[AdminNewsletter] Supabase error:', error);
    return jsonResponse({ error: 'Impossible de charger les abonnements.' }, 500);
  }

  return jsonResponse({ data }, 200);
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!(await isAdminRequest())) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  const { allowed } = await checkRateLimit(`admin:newsletter:${getClientIp(request)}`, { max: 30, windowMs: 60_000 });
  if (!allowed) {
    return jsonResponse({ error: 'Trop de requêtes.' }, 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Corps de requête invalide.' }, 400);
  }

  const validation = newsletterSchema.safeParse(body);

  if (!validation.success) {
    return jsonResponse({ error: getFirstZodIssue(validation.error) }, 400);
  }

  const normalizedEmail = sanitizeInput(validation.data.email.toLowerCase().trim());
  const supabase = createServerSupabaseClient();

  const { data: existingSubscription, error: fetchError } = await supabase
    .from('newsletter_subscriptions')
    .select('id')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (fetchError) {
    console.error('[AdminNewsletter] Supabase fetch error:', fetchError);
    return jsonResponse({ error: 'Erreur lors de la vérification de l’abonnement existant.' }, 500);
  }

  if (existingSubscription) {
    return jsonResponse({ error: 'Cet e-mail est déjà abonné.' }, 409);
  }

  const { error: insertError } = await supabase
    .from('newsletter_subscriptions')
    .insert({
      email: normalizedEmail,
      subscribed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_active: true,
    });

  if (insertError) {
    console.error('[AdminNewsletter] Supabase insert error:', insertError);
    return jsonResponse({ error: 'Impossible de créer l’abonnement.' }, 500);
  }

  return jsonResponse({ success: true, message: 'Abonnement créé avec succès.' }, 201);
}

export async function PUT(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'GET, POST' });
}

export async function PATCH(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'GET, POST' });
}

export async function DELETE(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'GET, POST' });
}
