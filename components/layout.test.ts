/** @jest-environment jsdom */
import React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Footer, Header } from "./layout";

jest.mock("next/navigation", () => ({ usePathname: () => "/analyze" }));

let element: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  element = document.createElement("div");
  document.body.appendChild(element);
  root = createRoot(element);
});

afterEach(() => {
  act(() => root.unmount());
  element.remove();
});

it("keeps analysis and post-click help visible outside the closed navigation", () => {
  act(() => root.render(React.createElement(Header)));
  expect(element.querySelector('a[href="/analyze"]')?.getAttribute("aria-current")).toBe("page");
  expect(element.querySelector('a[href="/deja-clique"]')?.textContent).toContain("J’ai déjà cliqué");
  expect(element.querySelector<HTMLElement>("#navigation-mobile")?.hidden).toBe(true);
});

it("returns focus to the menu button when Escape closes it", () => {
  act(() => root.render(React.createElement(Header)));
  const toggle = element.querySelector<HTMLButtonElement>('button[aria-controls="navigation-mobile"]')!;
  const panel = element.querySelector<HTMLElement>("#navigation-mobile")!;
  act(() => toggle.click());
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(panel.hidden).toBe(false);
  const link = panel.querySelector<HTMLAnchorElement>("a")!;
  link.focus();
  act(() => link.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(panel.hidden).toBe(true);
  expect(document.activeElement).toBe(toggle);
});

it("does not claim legal compliance or a hosting region in the footer", () => {
  act(() => root.render(React.createElement(Footer)));
  expect(element.textContent).not.toMatch(/conforme RGPD|hébergé en Europe/i);
  expect(element.querySelector('a[href="/rgpd"]')).not.toBeNull();
});

it("retire les liens de contact général du menu et du pied de page", () => {
  act(() => root.render(React.createElement(React.Fragment, null, React.createElement(Header), React.createElement(Footer))));
  expect(element.querySelector('a[href="/contact"], a[href^="mailto:"]')).toBeNull();
  expect(element.querySelector('a[href="/report"]')).not.toBeNull();
});

it("uses the supplied wordmark in both global navigation areas", () => {
  act(() => root.render(React.createElement(React.Fragment, null, React.createElement(Header), React.createElement(Footer))));
  expect(element.querySelector('header a[aria-label="Anti-Pépins : accueil"] img')?.getAttribute("src")).toBe("/brand-wordmark.webp");
  expect(element.querySelector('footer img[alt="Anti-Pépins"]')?.getAttribute("src")).toBe("/brand-wordmark.webp");
});
