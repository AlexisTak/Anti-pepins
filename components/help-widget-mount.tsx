"use client";

// components/help-widget-mount.tsx
// Point de montage du bouton flottant d'aide.
//
// Le `dynamic(..., { ssr: false })` doit vivre dans un Client Component :
// Next l'interdit dans un Server Component, et `MainLayout` en est redevenu un.
// Ce fichier isole donc la frontière client autour du seul HelpWidget, sans
// entraîner tout le layout avec lui.

import dynamic from "next/dynamic";

const HelpWidget = dynamic(
  () => import("@/components/help-widget").then((m) => m.HelpWidget),
  { ssr: false },
);

export function HelpWidgetMount(): React.JSX.Element {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 print:hidden">
      <HelpWidget />
    </div>
  );
}
