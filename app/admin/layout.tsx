import type { ReactNode } from 'react';

import { AdminSessionKeeper } from './AdminSessionKeeper';

/**
 * Layout de l'espace d'administration.
 *
 * Son unique rôle : monter le signal de vivacité sur toutes les pages admin, de
 * sorte que la session expire dès la fermeture du dernier onglet du panel.
 */
export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <AdminSessionKeeper />
      {children}
    </>
  );
}
