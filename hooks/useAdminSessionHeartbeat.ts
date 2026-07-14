'use client';

import { useEffect } from 'react';

/**
 * Signale au serveur que l'onglet d'administration est toujours ouvert.
 *
 * Tant que ce hook bat, la session vit. Dès que l'onglet se ferme, les
 * battements cessent et le serveur révoque la session (voir `lib/admin-session.ts`).
 *
 * Volontairement construit sur un battement plutôt que sur `beforeunload` : le
 * navigateur ne distingue pas la fermeture d'un onglet de son rechargement, et
 * se déconnecter sur cet événement reviendrait à éjecter l'administrateur à
 * chaque F5.
 */

/** Doit rester nettement inférieur au TTL serveur (60 s). */
const HEARTBEAT_INTERVAL_MS = 20_000;

async function sendAction(action: 'heartbeat' | 'end'): Promise<void> {
  try {
    await fetch('/api/admin/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
      // Le battement n'a aucun intérêt à être rejoué : s'il échoue, le suivant
      // arrive dans 20 s, bien avant l'expiration du marqueur.
      keepalive: true,
    });
  } catch {
    // Une coupure réseau passagère ne doit pas faire de bruit dans la console :
    // le battement suivant rattrapera.
  }
}

/**
 * @param enabled Faux sur la page de connexion, qui n'est pas authentifiée.
 */
export function useAdminSessionHeartbeat(enabled = true): void {
  useEffect(() => {
    if (!enabled) return;

    void sendAction('heartbeat');

    const interval = setInterval(() => {
      // Inutile de battre pour un onglet en arrière-plan que l'utilisateur a
      // quitté : s'il ne revient pas, la session doit s'éteindre. Le battement
      // reprend dès qu'il redevient visible (voir `visibilitychange`).
      if (document.visibilityState === 'visible') {
        void sendAction('heartbeat');
      }
    }, HEARTBEAT_INTERVAL_MS);

    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'visible') void sendAction('heartbeat');
    };

    /**
     * L'onglet disparaît — fermeture, ou simple rechargement, impossible à
     * distinguer ici.
     *
     * On n'envoie donc PAS de déconnexion : on demande au serveur de ramener la
     * durée de vie du marqueur à quelques secondes. Un rechargement le restaure
     * par son premier battement ; une vraie fermeture le laisse expirer.
     *
     * `sendBeacon` est le seul transport fiable à cet instant : le navigateur le
     * remet en file d'attente et l'envoie même après la destruction de la page,
     * là où un `fetch` classique serait annulé.
     */
    const onPageHide = (): void => {
      const payload = new Blob([JSON.stringify({ action: 'closing' })], {
        type: 'application/json',
      });
      navigator.sendBeacon('/api/admin/session', payload);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [enabled]);
}

/** Met fin à la session côté serveur. À appeler lors d'une déconnexion explicite. */
export async function endAdminSessionFromClient(): Promise<void> {
  await sendAction('end');
}
