import { getEmailInput } from "./email-input";

const empty = { mainValue: "", contextFields: {}, imageBase64: "", emailLinks: [] };

describe("saisie d'un email", () => {
  it("accepte une image et un lien sans inventer de corps de message", () => {
    expect(getEmailInput({ ...empty, imageBase64: "data:image/png;base64,test", emailLinks: [{ value: "https://example.com" }] }))
      .toEqual({ value: "", hasContent: true });
  });

  it("accepte une image seule", () => {
    expect(getEmailInput({ ...empty, imageBase64: "data:image/png;base64,test" }).hasContent).toBe(true);
  });

  it("accepte un lien seul", () => {
    expect(getEmailInput({ ...empty, emailLinks: [{ value: "https://example.com" }] }).hasContent).toBe(true);
  });

  it("refuse une saisie vide, y compris les lignes de liens vides", () => {
    expect(getEmailInput({ ...empty, mainValue: "  ", emailLinks: [{ value: " " }] }).hasContent).toBe(false);
  });

  it("préserve le corps intégral même quand l'expéditeur est renseigné", () => {
    const mainValue = "Bonjour, ceci est le début du message. ".repeat(12) + "Envoyez votre code bancaire.";
    expect(getEmailInput({ ...empty, mainValue, contextFields: { senderEmail: "contact@example.com" } }).value)
      .toBe(mainValue);
  });
});
