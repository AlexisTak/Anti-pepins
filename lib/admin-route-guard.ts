/**
 * @file admin-route-guard.ts
 * Contrôle d'accès des routes `/api/admin`.
 *
 * Portait aussi le quota par administrateur ; le rate limiting a été retiré du
 * projet, il ne reste que la vérification de rôle. Elle est centralisée ici
 * pour que toutes les routes admin renvoient le même 403, et pour exposer le
 * contexte admin (identifiant, email) aux appelants qui en ont besoin.
 *
 * `proxy.ts` a déjà validé le cookie et le rôle avant d'atteindre la route :
 * ce contrôle est une défense en profondeur, pas l'unique barrière.
 */

import { NextResponse } from 'next/server';

import { getAdminRequestContext, type AdminRequestContext } from '@/lib/supabase/auth';

export interface AdminGuardOptions {
  /** Les routes `/api/analyze` répondent en français — leur laisser leur message. */
  readonly unauthorizedMessage?: string;
}

export type AdminGuardResult =
  | { readonly ok: true; readonly admin: AdminRequestContext }
  | { readonly ok: false; readonly response: NextResponse };

export async function guardAdminRoute(
  { unauthorizedMessage = 'Unauthorized' }: AdminGuardOptions = {},
): Promise<AdminGuardResult> {
  const admin = await getAdminRequestContext();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: unauthorizedMessage }, { status: 403 }),
    };
  }

  return { ok: true, admin };
}
