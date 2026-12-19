/** @jest-environment jsdom */
import { act, createElement, type ElementType, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import ReportClient from "@/app/report/ReportClient";
import DejaCliquePage from "@/app/deja-clique/page";
import { HelpWidget } from "./help-widget";

jest.mock("@/components/layout", () => ({
  MainLayout: ({ children }: { children: ReactNode }) => createElement("main", null, children),
  SectionHeader: ({ as = "h2", id, title }: { as?: ElementType; id?: string; title: string }) =>
    createElement(as, { id }, title),
}));
jest.mock("@/components/ScamTypesSection", () => ({ __esModule: true, default: () => null }));

const fakeFetch = jest.fn();
const originalFetch = globalThis.fetch;
const globals = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
let container: HTMLDivElement;
let root: Root;

function button(label: string): HTMLButtonElement {
  const match = [...container.querySelectorAll("button")].find(candidate => candidate.textContent?.includes(label));
  if (!match) throw Error(`Bouton absent : ${label}`);
  return match;
}

beforeEach(() => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  fakeFetch.mockReset();
  globalThis.fetch = fakeFetch;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  globalThis.fetch = originalFetch;
  globals.IS_REACT_ACT_ENVIRONMENT = false;
});

test("signalement : liens officiels, sans collecte ni envoi", async () => {
  await act(async () => root.render(createElement(ReportClient)));
  expect(container.querySelector("h1")?.textContent).toBe("Signaler une arnaque");
  expect(container.querySelector('a[href="https://www.cybermalveillance.gouv.fr/17cyber"]')).not.toBeNull();
  expect(container.querySelector("form")).toBeNull();
  expect(fakeFetch).not.toHaveBeenCalled();
});

test("widget : focus à l’ouverture, focus rendu à la fermeture par Échap", async () => {
  await act(async () => root.render(createElement(HelpWidget)));
  const trigger = button("Besoin d");
  await act(async () => trigger.click());
  const panel = container.querySelector('[role="dialog"]');
  const close = panel?.querySelector("button");
  expect(document.activeElement).toBe(close);
  expect(trigger.getAttribute("aria-controls")).toBe(panel?.id);
  expect(panel?.textContent).toContain("Certains appels sont payants");
  await act(async () => { close?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

test("urgence : distingue la police du service d’opposition à la carte", () => {
  container.innerHTML = renderToStaticMarkup(createElement(DejaCliquePage));
  expect(container.querySelector('a[href="tel:17"]')?.textContent).toContain("Police en urgence");
  expect(container.querySelector('a[href="tel:0892705705"]')?.textContent).toContain("Opposition à la carte");
  expect(container.textContent).not.toContain("Urgence vitale");
});
