import { jsonResponse as json } from '@/lib/api-helpers';

export const runtime = 'edge';

// Pas de collecte, de lecture de la requête ni de transmission par e-mail.
export async function POST(): Promise<Response> {
  return json({ success: false, error: 'Anti-Pépins ne collecte plus de signalements. Consultez notre page de signalement pour les démarches officielles.' }, 410, { 'Cache-Control': 'no-store' });
}
