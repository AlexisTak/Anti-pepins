/**
 * @file route.ts
 * Vivacité de la session admin : battements et signal de fermeture.
 *
 * Exclu du contrôle de vivacité par le proxy (voir `ADMIN_SESSION_PATH`) : c'est
 * ce point de terminaison qui maintient la session en vie, le soumettre au
 * contrôle créerait une dépendance circulaire. L'authentification, elle, reste
 * exigée — le proxy a déjà validé le cookie et le rôle avant d'arriver ici, et
 * on revérifie côté route par défense en profondeur.
 */

import { NextRequest, NextResponse } from 'next/server';

import { getAdminRequestContext } from '@/lib/supabase/auth';
// Limité par identifiant d'administrateur, et non par IP : plusieurs onglets d'un
// même admin partagent la même IP, et c'est bien lui qu'on veut borner.
import { checkRateLimit } from '@/lib/ratelimit';
import {
  touchAdminSession,
  markAdminSessionClosing,
  endAdminSession,
} from '@/lib/admin-session';

type SessionAction = 'heartbeat' | 'closing' | 'end';

const ACTIONS: Readonly<Record<SessionAction, (userId: string) => Promise<void>>> = {
  heartbeat: touchAdminSession,
  closing: markAdminSessionClosing,
  end: endAdminSession,
};

function isSessionAction(value: unknown): value is SessionAction {
  return value === 'heartbeat' || value === 'closing' || value === 'end';
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const admin = await getAdminRequestContext();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Généreux : un onglet bat toutes les 20 s, et plusieurs onglets peuvent être
  // ouverts. Assez serré, cependant, pour qu'on ne puisse pas marteler Redis.
  const rl = await checkRateLimit(`admin-session:${admin.userId}`, {
    max: 60,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de requêtes.' },
      {
        status: 429,
        headers: { 'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)) },
      },
    );
  }

  // `sendBeacon` impose son propre Content-Type et n'autorise pas les en-têtes
  // personnalisés : on ne peut donc pas exiger `application/json` ici, et on se
  // contente de parser le corps de façon défensive.
  let action: unknown;
  try {
    const body = (await req.json()) as unknown;
    action = typeof body === 'object' && body !== null ? (body as { action?: unknown }).action : undefined;
  } catch {
    return NextResponse.json({ error: 'Corps de requête invalide.' }, { status: 400 });
  }

  if (!isSessionAction(action)) {
    return NextResponse.json({ error: 'Action non reconnue.' }, { status: 400 });
  }

  await ACTIONS[action](admin.userId);

  return NextResponse.json({ success: true });
}
