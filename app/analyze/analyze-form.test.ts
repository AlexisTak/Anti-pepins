/** @jest-environment jsdom */
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { AnalyzeForm } from "./AnalyzeForm";

jest.mock("@/components/ds/AnalysisResultCard", () => ({
  AnalysisResultCard: () => createElement("p", null, "Verdict fictif"),
}));
jest.mock("@/components/social-share", () => ({ AnalyzeShareActions: () => null }));

let container: HTMLDivElement;
let root: Root;
const fakeFetch = jest.fn();
const fakeScroll = jest.fn();
const globals = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };
const originalFetch = globalThis.fetch;
const originalMatchMedia = window.matchMedia;
const originalScroll = HTMLElement.prototype.scrollIntoView;

function button(label: string): HTMLButtonElement {
  const match = Array.from(container.querySelectorAll("button")).find((item) => item.textContent?.includes(label));
  if (!match) throw Error(`Bouton absent : ${label}`);
  return match;
}

function editMessage(text: string): void {
  const input = container.querySelector("textarea");
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
  if (!input || !setter) throw Error("Champ principal absent");
  setter.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function response() {
  return {
    ok: true,
    json: async () => ({ success: true, data: { risk: "uncertain" } }),
  };
}

beforeEach(async () => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  fakeFetch.mockReset();
  fakeScroll.mockReset();
  globalThis.fetch = fakeFetch;
  window.matchMedia = jest.fn().mockReturnValue({ matches: true });
  HTMLElement.prototype.scrollIntoView = fakeScroll;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(createElement(AnalyzeForm)));
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  globalThis.fetch = originalFetch;
  window.matchMedia = originalMatchMedia;
  HTMLElement.prototype.scrollIntoView = originalScroll;
  globals.IS_REACT_ACT_ENVIRONMENT = false;
});

test("annonce les erreurs de saisie sans envoyer de requête", async () => {
  await act(async () => button("Analyser maintenant").click());
  expect(container.querySelector("[role=alert]")?.textContent).toContain("champ principal");
  expect(container.querySelector("textarea")?.getAttribute("aria-invalid")).toBe("true");
  expect(container.querySelector("textarea")?.getAttribute("aria-describedby")).toBe("analyze-privacy analysis-error");
  await act(async () => editMessage("Un message fictif"));
  expect(container.querySelector("textarea")?.hasAttribute("aria-invalid")).toBe(false);
  expect(fakeFetch).not.toHaveBeenCalled();
});

test("annule une requête après une édition et ignore sa réponse arrivée tardivement", async () => {
  let finish: (value: ReturnType<typeof response>) => void = () => undefined;
  fakeFetch.mockImplementation(() => new Promise<ReturnType<typeof response>>(resolve => { finish = resolve; }));
  await act(async () => editMessage("Ancien message"));
  await act(async () => button("Analyser maintenant").click());
  const signal = fakeFetch.mock.calls[0]?.[1].signal as AbortSignal;
  expect(signal.aborted).toBe(false);
  await act(async () => editMessage("Nouveau message"));
  expect(signal.aborted).toBe(true);
  await act(async () => finish(response()));
  expect(container.querySelector("[role=region]")).toBeNull();
  expect(button("Analyser maintenant").disabled).toBe(false);
});

test("place le focus sur le verdict sans animation, puis efface ce verdict après une édition", async () => {
  fakeFetch.mockResolvedValue(response());
  await act(async () => editMessage("Message fictif"));
  await act(async () => button("Analyser maintenant").click());
  const verdict = container.querySelector("[role=region]");
  expect(verdict?.textContent).toContain("Verdict fictif");
  expect(document.activeElement).toBe(verdict);
  expect(fakeScroll).toHaveBeenCalledWith({ behavior: "instant", block: "start" });
  await act(async () => editMessage("Contenu modifié"));
  expect(container.querySelector("[role=region]")).toBeNull();
});

test("associe les libellés de contexte aux listes déroulantes", () => {
  const selects = [...container.querySelectorAll("select")];
  expect(selects.length).toBe(4);
  expect(selects.every((select) => select.labels?.length === 1)).toBe(true);
});

test("affiche le refus d’un fichier image de type non pris en charge", async () => {
  await act(async () => root.render(createElement(AnalyzeForm, { imageAvailable: true })));
  await act(async () => button("Image").click());
  const input = container.querySelector<HTMLInputElement>("input[type=file]");
  if (!input) throw Error("Champ image absent");
  Object.defineProperty(input, "files", {
    configurable: true,
    value: [new File(["texte fictif"], "notes.txt", { type: "text/plain" })],
  });
  await act(async () => { input.dispatchEvent(new Event("change", { bubbles: true })); });
  expect(container.querySelector("[role=alert]")?.textContent).toContain("Format non supporté");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-describedby")).toBe("analysis-error");
  expect(fakeFetch).not.toHaveBeenCalled();
});

test("la variante embarquée vérifie un texte en mode auto sans navigation et annonce le résultat", async () => {
  await act(async () => root.render(createElement(AnalyzeForm, { variant: "embedded" })));
  expect(container.querySelector('[aria-label="Type de contenu"]')).toBeNull();
  expect(container.querySelector("select")).toBeNull();
  expect(container.querySelector("input[type=file]")).toBeNull();
  const address = window.location.href;
  await act(async () => button("Vérifier").click());
  expect(container.querySelector("[role=alert]")?.textContent).toContain("Collez un message");
  await act(async () => editMessage("Un SMS fictif à vérifier."));
  expect(fakeFetch).not.toHaveBeenCalled();
  fakeFetch.mockResolvedValue(response());
  await act(async () => button("Vérifier").click());
  const [url, options] = fakeFetch.mock.calls[0];
  expect(url).toBe("/api/analyze");
  expect(options.method).toBe("POST");
  expect(JSON.parse(options.body)).toEqual({ value: "Un SMS fictif à vérifier." });
  expect(window.location.href).toBe(address);
  expect(document.activeElement).toBe(container.querySelector("[role=region]"));
});

test.each(["", "Un message avec une capture fictive"])(
  "la variante embarquée soumet une capture sans envoyer son nom de fichier (%s)",
  async (text) => {
    await act(async () => root.render(createElement(AnalyzeForm, { variant: "embedded", imageAvailable: true })));
    if (text) await act(async () => editMessage(text));
    const input = container.querySelector<HTMLInputElement>("input[type=file]");
    if (!input) throw Error("Champ image absent");
    Object.defineProperty(input, "files", {
      configurable: true,
      value: [new File(["fixture"], "NOM-PRIVE.png", { type: "image/png" })],
    });
    const dataUrl = "data:image/png;base64,Zml4dHVyZQ==";
    const reader = jest.spyOn(FileReader.prototype, "readAsDataURL").mockImplementation(function (this: FileReader) {
      Object.defineProperty(this, "result", { value: dataUrl });
      this.dispatchEvent(new ProgressEvent("load"));
    });
    try {
      await act(async () => { input.dispatchEvent(new Event("change", { bubbles: true })); });
      fakeFetch.mockResolvedValue(response());
      await act(async () => button("Vérifier").click());
      const [url, options] = fakeFetch.mock.calls[0];
      expect(url).toBe("/api/analyze");
      expect(options.body).not.toContain("NOM-PRIVE");
      expect(JSON.parse(options.body)).toEqual({
        value: text || "capture-ecran",
        imageBase64: dataUrl,
        ...(text ? {} : { type: "image" }),
      });
    } finally {
      reader.mockRestore();
    }
  },
);

function editField(label: string, value: string): void {
  const input = [...container.querySelectorAll("input")].find(node =>
    node.getAttribute("aria-label") === label || [...(node.labels ?? [])].some(item => item.textContent?.trim() === label));
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  if (!input || !setter) throw Error("Champ absent : " + label);
  setter.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

test("l’accueil conserve l’e-mail collé et transmet l’expéditeur ainsi que le lien joint", async () => {
  await act(async () => root.render(createElement(AnalyzeForm, { variant: "embedded" })));
  await act(async () => editMessage("Un remboursement de soins est en attente."));
  await act(async () => button("Analyser un e-mail").click());
  expect(container.querySelector("textarea")?.value).toBe("Un remboursement de soins est en attente.");
  await act(async () => {
    editField("Expéditeur", "Expéditeur de recette");
    editField("Email expéditeur", "expediteur@fixture.example");
    editField("Objet", "Remboursement de soins");
  });
  await act(async () => button("Ajouter un lien").click());
  await act(async () => editField("Lien joint à l'email", "https://portail-fictif.example/"));
  fakeFetch.mockResolvedValue(response());
  await act(async () => button("Vérifier").click());
  expect(JSON.parse(fakeFetch.mock.calls[0][1].body)).toEqual({
    type: "email", value: "Un remboursement de soins est en attente.",
    contextFields: { senderName: "Expéditeur de recette", senderEmail: "expediteur@fixture.example", subject: "Remboursement de soins" },
    emailLinks: ["https://portail-fictif.example/"],
  });
});

test("l’accueil accepte un e-mail dont seul le lien joint est disponible", async () => {
  await act(async () => root.render(createElement(AnalyzeForm, { variant: "embedded" })));
  await act(async () => button("Analyser un e-mail").click());
  await act(async () => button("Ajouter un lien").click());
  await act(async () => editField("Lien joint à l'email", "https://portail-fictif.example/"));
  fakeFetch.mockResolvedValue(response());
  await act(async () => button("Vérifier").click());
  expect(JSON.parse(fakeFetch.mock.calls[0][1].body)).toEqual({
    type: "email", value: "", emailLinks: ["https://portail-fictif.example/"],
  });
  expect(container.querySelector("[role=region]")?.textContent).toContain("ne veut pas dire que le contenu est sûr");
});

test("le mode Email ne vide pas un texte déjà collé sur la page d’analyse", async () => {
  await act(async () => editMessage("Texte collé avant de sélectionner Email."));
  await act(async () => button("Email").click());
  expect(container.querySelector("textarea")?.value).toBe("Texte collé avant de sélectionner Email.");
});
