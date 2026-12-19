/** @jest-environment jsdom */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AnalysisResultCard, type AnalysisResultLike } from "./AnalysisResultCard";

const example: AnalysisResultLike = {
  analysisId: "preview",
  inputType: "message",
  risk: "suspicious",
  score: 45,
  recommendation: "Prenez le temps de vérifier.",
  actions: ["Contactez l’organisme par un canal officiel."],
  scamTypes: [],
  regex: { triggers: [] },
  timestamp: "2026-12-19T00:00:00Z",
};

function show(differences: Partial<AnalysisResultLike> = {}) {
  const box = document.createElement("div");
  box.innerHTML = renderToStaticMarkup(React.createElement(AnalysisResultCard, {
    result: { ...example, ...differences }, copied: false, onCopy: () => undefined,
  }));
  return box;
}

test("place les observations et les actions avant le score fermé dans les détails", () => {
  const box = show();
  const verdict = box.querySelector('[role="status"]')!;
  const details = box.querySelector("details")!;
  expect(verdict.textContent).toContain("Ce que nous avons repéré");
  expect(verdict.textContent).not.toContain("45");
  expect(details.open).toBe(false);
  expect(details.textContent).toContain("45");
  expect(box.textContent!.indexOf("Que faire maintenant")).toBeLessThan(box.textContent!.indexOf("Voir les détails"));
  expect(box.querySelector('a[href="/deja-clique"]')).not.toBeNull();
});

test("une analyse incertaine garde une consigne prudente et n’affiche pas l’indice", () => {
  const box = show({ risk: "uncertain", score: 0 });
  expect(box.querySelector('[role="status"]')?.textContent).toContain("Impossible de conclure");
  expect(box.textContent).not.toContain("Indice indicatif");
  expect(box.textContent).not.toContain("0/100");
});

test("distingue les contrôles locaux, le repli et une réponse IA validée", () => {
  const local = show({ risk: "uncertain", score: 0, reviewMethod: "local" });
  expect(local.textContent).toContain("Analyse locale sans alerte majeure");
  expect(local.textContent).toContain("ne suffisent pas");
  expect(show({ risk: "uncertain", score: 0, reviewMethod: "fallback" }).textContent).toContain("IA indisponible");
  expect(show({ risk: "safe", score: 5, reviewMethod: "ollama" }).textContent).toContain("règles locales et l’IA");
});

test("affiche le signal Clef à vérifier sans modifier un verdict incertain", () => {
  const box = show({ risk: "uncertain", clefSolicitation: true });
  expect(box.querySelector('[role="status"]')?.textContent).toContain("Impossible de conclure");
  expect(box.querySelector("details")?.textContent).toContain("Clef 2 : possible demande");
  expect(show({ risk: "uncertain" }).textContent).not.toContain("Clef 2");
});
