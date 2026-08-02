/**
 * @file admin-route-guard.ts
 * Contrôle d'accès et quota des routes `/api/admin`.
 *
 * Chaque route admin recopiait le même enchaînement « vérifier le rôle, puis
 * appeler `checkRateLimit` », et chaque copie passait l'IP brute comme
 * identifiant. Le préfixe Redis étant commun, toutes les sections du panel
 * s'incrémentaient mutuellement : ouvrir quelques onglets suffisait à épuiser
 * le quota de la route la plus stricte.
 *
 * D'où ce garde-fou unique : la portée (`scope`) est un paramètre obligatoire,
 * on ne peut donc plus l'oublier, et le compteur est tenu par identifiant
 * d'administrateur — deux admins derrière la même IP ne se pénalisent plus,
 * comme le fait déjà `app/api/admin/session/route.ts`.
 */

import { NextResponse } from 'next/server';

import { checkRateLimit } from '@/lib/ratelimit';
import { getAdminRequestContext, type AdminRequestContext } from '@/lib/supabase/auth';

export interface AdminGuardOptions {
  /**
   * Cloisonne le compteur. Unique par route ET par méthode : deux verbes d'une
   * même route ont des coûts différents et méritent des seaux séparés.
   * Convention : `admin-<ressource>:<opération>`.
   */
  readonly scope: string;
  readonly max: number;
  readonly windowMs?: number;
  /** Les routes `/api/analyze` répondent en français — leur laisser leur message. */
  readonly unauthorizedMessage?: string;
}

export type AdminGuardResult =
  | { readonly ok: true; readonly admin: AdminRequestContext }
  | { readonly ok: false; readonly response: NextResponse };

const DEFAULT_WINDOW_MS = 60_000;

export async function guardAdminRoute({
  scope,
  max,
  windowMs = DEFAULT_WINDOW_MS,
  unauthorizedMessage = 'Unauthorized',
}: AdminGuardOptions): Promise<AdminGuardResult> {
  const admin = await getAdminRequestContext();
  if (!admin) {
    // Le rôle est vérifié avant le quota : un visiteur non authentifié ne doit
    // pas pouvoir consommer le seau d'un administrateur.
    return {
      ok: false,
      response: NextResponse.json({ error: unauthorizedMessage }, { status: 403 }),
    };
  }

  const rl = await checkRateLimit(`${scope}:${admin.userId}`, { max, windowMs });
  if (!rl.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Trop de requêtes.' },
        {
          status: 429,
          headers: { 'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)) },
        },
      ),
    };
  }

  return { ok: true, admin };
}
