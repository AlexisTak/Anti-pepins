import { jsonResponse as json } from '@/lib/api-helpers';

export const runtime = 'edge';

// Pas de collecte, de lecture de la requête ni de transmission par e-mail.
export async function POST(): Promise<Response> {
  return json({ success: false, error: 'Le formulaire de demande de clés API est fermé. L’accès distant dépend de la configuration de l’exploitant.' }, 410, { 'Cache-Control': 'no-store' });
}
