"use client";

// Sommaire flottant : nécessite useState + scrollIntoView, donc client.
// Séparé du reste de la page pour que ce soit le seul bout de JS de nav
// hydraté — les sections qu'il pointe restent des Server Components.

import { useState } from "react";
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
  const [isOpen, setIsOpen] = useState(false);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setIsOpen(false);
  };

  return (
    <nav className="fixed top-20 right-4 z-40 lg:right-8" aria-label="Table des matières">
      <button onClick={() => setIsOpen(!isOpen)} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg shadow-sm hover:bg-slate-50 transition-colors" aria-expanded={isOpen}>
        <Menu className="h-4 w-4" aria-hidden="true" />
        <span className="text-sm font-semibold text-slate-700">Sommaire</span>
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
          <ul className="py-2">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <button onClick={() => scrollTo(section.id)} className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors">
                  {section.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  );
}
