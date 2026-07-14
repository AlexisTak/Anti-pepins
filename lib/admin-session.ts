/**
 * @file admin-session.ts
 * Vivacité de la session admin : la session ne survit pas à la fermeture de l'onglet.
 *
 * LE PROBLÈME
 * ───────────
 * Un panel d'administration laissé ouvert sur un poste partagé est une porte
 * ouverte. On veut donc qu'une session meure dès que l'onglet se ferme.
 *
 * POURQUOI PAS `beforeunload` / `pagehide`
 * ────────────────────────────────────────
 * Le navigateur ne distingue PAS la fermeture d'un onglet de son rechargement :
 * les deux déclenchent exactement les mêmes événements. Se déconnecter dessus
 * revient à déconnecter l'administrateur à chaque F5 — insupportable, et la
 * première chose qu'il désactiverait.
 *
 * LA SOLUTION : LA VIVACITÉ, PAS L'ÉVÉNEMENT
 * ──────────────────────────────────────────
 * L'onglet ouvert signale sa présence toutes les 20 s (« heartbeat »). Deux
 * marqueurs Redis en découlent :
 *
 *   - `bound`  (12 h) — cette session a déjà été rattachée à un onglet vivant.
 *   - `alive`  (60 s) — un onglet bat en ce moment.
 *
 * Le proxy en déduit l'état :
 *
 *   bound ✗ · alive ✗  → première ouverture après connexion   → on pose les deux
 *   bound ✓ · alive ✓  → onglet vivant                        → on laisse passer
 *   bound ✓ · alive ✗  → l'onglet a cessé de battre           → DÉCONNEXION
 *
 * Un rechargement ne casse rien : `alive` a encore 60 s devant lui, et le
 * nouvel onglet le rafraîchit en une seconde. Une fermeture, en revanche, arrête
 * les battements — et la session expire.
 *
 * Pour rendre la fermeture quasi immédiate plutôt que d'attendre 60 s, l'onglet
 * envoie un signal `closing` (via `sendBeacon`) qui ramène `alive` à 5 s. Un
 * rechargement le restaure aussitôt ; une vraie fermeture, non.
 *
 * DÉGRADATION
 * ───────────
 * Sans Upstash (développement local), le mécanisme est désactivé et laisse
 * passer. Un service de cache indisponible ne doit jamais verrouiller
 * l'administrateur hors de son propre panel.
 */

import { Redis } from '@upstash/redis';

/** Durée de vie d'un battement. Doit rester très supérieure à HEARTBEAT_INTERVAL_MS. */
const ALIVE_TTL_SECONDS = 60;

/** Fenêtre laissée après un signal de fermeture — le temps qu'un rechargement se manifeste. */
const CLOSING_TTL_SECONDS = 5;

/** Durée de vie maximale d'une session admin, battements ou non. */
const BOUND_TTL_SECONDS = 12 * 60 * 60;

/** Intervalle des battements côté client. Exporté pour que les deux restent cohérents. */
export const HEARTBEAT_INTERVAL_MS = 20_000;

export type AdminSessionState =
  /** Première requête après connexion : les marqueurs viennent d'être posés. */
  | 'fresh'
  /** Un onglet bat. */
  | 'alive'
  /** Les battements ont cessé : l'onglet a été fermé. */
  | 'expired'
  /** Redis indisponible : contrôle inopérant, on laisse passer. */
  | 'disabled';

let _redis: Redis | null = null;
let _checked = false;

function getRedis(): Redis | null {
  if (_checked) return _redis;
  _checked = true;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    // Bruyant à dessein. Une protection qui s'éteint sans le dire est pire que
    // pas de protection du tout : on croit être couvert alors qu'on ne l'est pas.
    // En production, l'absence d'Upstash est une erreur de configuration.
    const message =
      '[admin-session] UPSTASH_REDIS_REST_URL / _TOKEN absents : ' +
      "l'expiration automatique de la session admin à la fermeture de l'onglet est DÉSACTIVÉE.";

    if (process.env.NODE_ENV === 'production') {
      console.error(`${message} La session admin survivra à la fermeture du panel.`);
    } else {
      console.warn(`${message} (attendu en développement local)`);
    }
    return null;
  }

  _redis = new Redis({ url, token });
  return _redis;
}

const boundKey = (userId: string): string => `admin:bound:${userId}`;
const aliveKey = (userId: string): string => `admin:alive:${userId}`;

/**
 * Détermine l'état de la session et pose les marqueurs si c'est la première
 * requête suivant la connexion.
 *
 * Appelée par le proxy sur chaque requête admin.
 */
export async function evaluateAdminSession(userId: string): Promise<AdminSessionState> {
  const redis = getRedis();
  if (!redis) return 'disabled';

  try {
    const [bound, alive] = await Promise.all([
      redis.exists(boundKey(userId)),
      redis.exists(aliveKey(userId)),
    ]);

    if (alive === 1) return 'alive';

    // L'onglet ne bat plus, alors que la session avait été rattachée : il a été
    // fermé (ou la machine s'est endormie). Dans les deux cas, on coupe.
    if (bound === 1) return 'expired';

    // Ni l'un ni l'autre : la session vient d'être ouverte par une vraie
    // authentification (le cookie a déjà été validé en amont par le proxy).
    await Promise.all([
      redis.set(boundKey(userId), '1', { ex: BOUND_TTL_SECONDS }),
      redis.set(aliveKey(userId), '1', { ex: ALIVE_TTL_SECONDS }),
    ]);
    return 'fresh';
  } catch (err) {
    // Ne jamais enfermer l'administrateur dehors sur une panne de cache.
    console.error('[admin-session] Redis indisponible, contrôle de vivacité ignoré :', err);
    return 'disabled';
  }
}

/** Battement : l'onglet est toujours ouvert. */
export async function touchAdminSession(userId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.set(aliveKey(userId), '1', { ex: ALIVE_TTL_SECONDS });
  } catch (err) {
    console.error('[admin-session] Battement non enregistré :', err);
  }
}

/**
 * L'onglet se ferme — ou se recharge, on ne peut pas le savoir.
 *
 * On ne supprime donc pas le marqueur : on réduit sa durée de vie à quelques
 * secondes. Un rechargement le restaurera par son premier battement ; une vraie
 * fermeture le laissera expirer.
 */
export async function markAdminSessionClosing(userId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.set(aliveKey(userId), '1', { ex: CLOSING_TTL_SECONDS });
  } catch (err) {
    console.error('[admin-session] Signal de fermeture non enregistré :', err);
  }
}

/** Déconnexion explicite : les deux marqueurs disparaissent. */
export async function endAdminSession(userId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.del(boundKey(userId), aliveKey(userId));
  } catch (err) {
    console.error('[admin-session] Fin de session non enregistrée :', err);
  }
}
