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
