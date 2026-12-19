"use client";

import { useId, useRef, useState, type MouseEvent } from "react";
import { Menu } from "lucide-react";

const SECTIONS = [
  { id: "comment-ca-marche", label: "Comment ça marche" },
  { id: "fiabilite", label: "Fiabilité" },
  { id: "ce-qui-est-verifie", label: "Vérifications" },
  { id: "statistiques", label: "Stats" },
  { id: "exemples-arnaques", label: "Exemples" },
  { id: "technologies", label: "Technologies" },
  { id: "comparaison", label: "Comparaison" },
  { id: "faq", label: "FAQ" },
] as const;

export function TableOfContents(): React.JSX.Element {
  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  function followSection(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    document.getElementById(id)?.focus({ preventScroll: true });
    setIsOpen(false);
  }

  return (
    <nav
      className="relative w-fit max-w-full"
      aria-label="Table des matières"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isOpen) return;
        event.preventDefault();
        setIsOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
        aria-expanded={isOpen}
        aria-controls={panelId}
      >
        <Menu className="h-4 w-4" aria-hidden="true" />
        <span className="text-sm font-semibold text-slate-700">Sommaire des explications</span>
      </button>
      <ul
        id={panelId}
        hidden={!isOpen}
        className="mt-2 w-72 max-w-full rounded-lg border border-slate-200 bg-white py-2"
      >
        {SECTIONS.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              onClick={(event) => followSection(event, section.id)}
              className="block w-full px-4 py-2 text-sm text-slate-700 hover:bg-brand-50 hover:text-brand-700 focus-visible:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700"
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
