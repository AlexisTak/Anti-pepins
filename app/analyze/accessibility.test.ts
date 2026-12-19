/** @jest-environment jsdom */
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import AccessibilitePage from "../accessibilite/page";
import AnalyzeClient from "./AnalyzeClient";
import { TableOfContents } from "./TableOfContents";
import { VerdictBanner } from "@/components/ds/VerdictBanner";


jest.mock("@/components/layout", () => ({
  MainLayout: ({ children }: { children: import("react").ReactNode }) => createElement("main", null, children),
}));

test("le sommaire place le focus sur la cible et rend le focus au bouton après Échap", async () => {
  const globals = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = globals.IS_REACT_ACT_ENVIRONMENT;
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement("div");
  const section = document.createElement("section");
  section.id = "faq";
  section.tabIndex = -1;
  document.body.append(container, section);
  const root = createRoot(container);
  try {
    await act(async () => root.render(createElement(TableOfContents)));
    const toggle = container.querySelector("button");
    const panel = container.querySelector("ul");
    if (!toggle || !panel) throw Error("Sommaire absent");
    expect(toggle.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.hidden).toBe(true);

    await act(async () => toggle.click());
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const link = panel.querySelector<HTMLAnchorElement>('[href="#faq"]');
    if (!link) throw Error("Lien FAQ absent");
    link.focus();
    await act(async () => { link.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
    expect(document.activeElement).toBe(toggle);
    expect(panel.hidden).toBe(true);

    await act(async () => toggle.click());
    await act(async () => link.click());
    expect(document.activeElement).toBe(section);
    expect(panel.hidden).toBe(true);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    section.remove();
    globals.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});

test("l’information sur l’accessibilité ne revendique pas de conformité et conserve un seul élément main", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(createElement(AccessibilitePage));
  expect(container.querySelectorAll("main")).toHaveLength(1);
  expect(container.textContent).toContain("Aucun résultat d’audit RGAA en cours de validité");
  expect(container.textContent).not.toContain("conformité partielle");
  expect(container.querySelector('a[href="/contact"]')).toBeNull();
  expect(container.querySelector('a[href="https://formulaire.defenseurdesdroits.fr"]')).not.toBeNull();
});

test("le bandeau expose le niveau et le score aux technologies d’assistance quand le verdict est établi", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(createElement(VerdictBanner, {
    level: "dangerous",
    score: 70,
    imperative: "N’agissez pas avant de vérifier.",
  }));
  const alert = container.querySelector('[role="alert"]');
  expect(alert?.querySelector("h4")?.textContent).toContain("N’agissez pas");
  const score = alert?.querySelector("p");
  expect(score?.textContent).toContain("70/100");
  expect(score?.hasAttribute("aria-hidden")).toBe(false);
});

test("la page affiche l’aide urgente avant le formulaire et une seule action d’analyse", () => {
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(createElement(AnalyzeClient));
  const help = page.querySelector('a[href="/deja-clique"]');
  const form = page.querySelector("#analyze-form");
  expect(page.querySelectorAll("h1")).toHaveLength(1);
  expect(help?.textContent).toContain("J’ai déjà cliqué ou payé");
  expect(help && form && help.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING)
    .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(form?.getAttribute("aria-labelledby")).toBe("analyze-form-title");
  const actions = [...page.querySelectorAll("button")].filter(button => button.textContent?.includes("Analyser maintenant"));
  expect(actions).toHaveLength(1);
  expect(form?.contains(actions[0])).toBe(true);
});
