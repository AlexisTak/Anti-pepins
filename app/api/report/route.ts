export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { verifyTurnstileToken, isTurnstileToken } from '@/lib/turnstile';
import { jsonResponse as json } from '@/lib/api-helpers';
import { isRawReportInput, validateReportInput } from '@/lib/validation/report';
import { recordReportEntities, loadListsFromSupabase } from '@/lib/analyzer';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeUserAgent(raw: string | null): string | null {
  if (raw === null) return null;
  return raw.replaceAll(/[^\x20-\x7E]/g, '').slice(0, 512) || null;
}

export async function POST(request: Request): Promise<NextResponse> {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`report:${ip}`, { max: 5, windowMs: 60 * 60 * 1000 });
  if (!rl.allowed) {
    return json(
      { error: 'Trop de requêtes. Veuillez patienter avant de réessayer.' },
      429,
      { 'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)) }
    );
  }

  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json({ error: 'Content-Type invalide. Attendu : application/json' }, 415);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return json({ error: 'Corps de la requête invalide ou malformé.' }, 400);
  }

  const turnstileToken = isRecord(rawBody) ? rawBody['turnstileToken'] : undefined;
  if (!isTurnstileToken(turnstileToken)) {
    return json({ error: 'Captcha Turnstile requis.' }, 400);
  }

  const turnstileVerification = await verifyTurnstileToken(turnstileToken, ip, request);
  if (!turnstileVerification.success) {
    return json({ error: 'Captcha invalide ou expiré.', details: turnstileVerification.errorCodes }, 403);
  }

  if (!isRawReportInput(rawBody)) {
    return json({ error: 'Structure de données invalide.' }, 400);
  }

  const validation = validateReportInput(rawBody);
  if (!validation.ok) {
    return json({ error: 'Données invalides.', details: validation.errors }, 422);
  }

  try {
    const supabase = createServerSupabaseClient();

    const { data: inserted, error: dbError } = await supabase
      .from('reports')
      .insert({
        scam_type: validation.data.scamType,
        incident_date: validation.data.incidentDate,
        description: validation.data.description,
        amount: validation.data.amount,
        contact_email: validation.data.contactEmail,
        receive_copy: validation.data.receiveCopy,
        need_help: validation.data.needHelp,
        ip_address: ip,
        user_agent: sanitizeUserAgent(request.headers.get('user-agent')),
      })
      .select('id')
      .single();

    if (dbError) {
      console.error('[ReportAPI] Supabase error:', JSON.stringify(dbError));
      return json({ error: "Erreur lors de l'enregistrement. Veuillez réessayer." }, 500);
    }

    // Boucle de rétroaction : les URLs, emails et numéros cités dans le
    // signalement sont comptabilisés. Une entité signalée par plusieurs
    // personnes indépendantes bascule seule en liste noire, sans attendre une
    // modération — une campagne d'arnaque fait ses victimes en quelques heures.
    //
    // Volontairement hors du chemin critique : si cette comptabilisation échoue,
    // le signalement de la victime reste enregistré et la réponse reste un
    // succès. Elle a fait sa part.
    if (inserted?.id) {
      await loadListsFromSupabase();
      await recordReportEntities(
        inserted.id,
        validation.data.description,
        // Exclut l'adresse de la victime : elle la cite dans son propre récit.
        validation.data.contactEmail,
      ).catch((err) => {
        console.error('[ReportAPI] Boucle de rétroaction indisponible:', err);
      });
    }

    return json({ success: true, message: 'Votre signalement a bien été envoyé.' }, 201);
  } catch (err) {
    console.error('[ReportAPI] Unexpected error:', err);
    return json({ error: 'Erreur interne. Veuillez réessayer ultérieurement.' }, 500);
  }
}

export async function GET(): Promise<NextResponse> {
  return json({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' });
}

export async function PUT(): Promise<NextResponse> {
  return json({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' });
}

export async function DELETE(): Promise<NextResponse> {
  return json({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' });
}

export async function PATCH(): Promise<NextResponse> {
  return json({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' });
}