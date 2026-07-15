import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { logAdminAction } from '@/lib/admin-audit';
import {
  findCompanyContact,
  isContactSearchConfigured,
  saveSiretAlertContactSearch,
  updateSiretAlertStatus,
} from '@/lib/analyzer';

interface RouteParams {
  params: Promise<{ id: string }>;
}

async function handleFindContact(id: string, ip: string): Promise<NextResponse> {
  if (!isContactSearchConfigured()) {
    return NextResponse.json({ error: 'Recherche IA non configurée (MISTRAL_API_KEY manquant).' }, { status: 400 });
  }

  const supabase = createServerSupabaseClient();
  const { data: alert, error: fetchError } = await supabase
    .from('siret_misuse_alerts')
    .select('company_name, company_address')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!alert) return NextResponse.json({ error: 'Alerte introuvable.' }, { status: 404 });

  const result = await findCompanyContact(alert.company_name, alert.company_address ?? undefined);

  const toSave = result ?? {
    phone: null,
    email: null,
    note: "Recherche indisponible (délai dépassé, erreur réseau, ou aucune information trouvée).",
    sources: [],
  };

  const saved = await saveSiretAlertContactSearch(id, toSave);
  if (!saved) return NextResponse.json({ error: 'Échec de la sauvegarde.' }, { status: 500 });

  await logAdminAction('siret-alert:find-contact', `siret_misuse_alert:${id}`, { found: result !== null }, ip);

  return NextResponse.json({ message: 'Recherche effectuée.', data: toSave });
}

async function handleUpdateStatus(
  id: string,
  body: { contacted?: unknown; notes?: unknown },
  ip: string,
): Promise<NextResponse> {
  const fields: { contacted?: boolean; notes?: string } = {};
  if (typeof body.contacted === 'boolean') fields.contacted = body.contacted;
  if (typeof body.notes === 'string') fields.notes = body.notes.slice(0, 2000);

  if (Object.keys(fields).length === 0) {
    return NextResponse.json({ error: 'Aucun champ valide à mettre à jour.' }, { status: 400 });
  }

  const saved = await updateSiretAlertStatus(id, fields);
  if (!saved) return NextResponse.json({ error: 'Échec de la mise à jour.' }, { status: 500 });

  await logAdminAction('siret-alert:update', `siret_misuse_alert:${id}`, fields, ip);
  return NextResponse.json({ message: 'Alerte mise à jour.' });
}

export async function PATCH(req: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const ip = getClientIp(req);
    // La recherche de contact appelle un modèle IA avec recherche web — plus
    // coûteuse et plus lente qu'une simple mise à jour de statut, d'où une
    // limite dédiée et plus stricte.
    const rl = await checkRateLimit(`admin-siret-alert:${ip}`, { max: 20, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)) } },
      );
    }

    const { id } = await params;
    if (!id) return NextResponse.json({ error: 'ID invalide' }, { status: 400 });

    const body = await req.json();

    if (body.action === 'find-contact') {
      return await handleFindContact(id, ip);
    }

    return await handleUpdateStatus(id, body, ip);
  } catch (error) {
    console.error('[admin/siret-alerts/[id] PATCH]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
