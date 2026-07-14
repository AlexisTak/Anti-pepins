'use client';

import { usePathname } from 'next/navigation';

import { useAdminSessionHeartbeat } from '@/hooks/useAdminSessionHeartbeat';

/**
 * Maintient la session admin en vie tant qu'un onglet du panel est ouvert.
 *
 * Monté par le layout `/admin`, il couvre TOUTES les pages d'administration —
 * pas seulement le tableau de bord. Sans cela, un administrateur resté sur
 * `/admin/stats` ou `/admin/quiz` cesserait de battre et se ferait déconnecter
 * au bout d'une minute, en plein travail.
 */
export function AdminSessionKeeper(): null {
  const pathname = usePathname();

  // La page de connexion n'est pas authentifiée : y battre produirait une salve
  // de 401 sans objet.
  useAdminSessionHeartbeat(pathname !== '/admin/login');

  return null;
}
