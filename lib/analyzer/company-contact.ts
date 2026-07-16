/**
 * @file company-contact.ts
 * Recherche best-effort de coordonnées publiques (téléphone/email) d'une
 * entreprise, via le connecteur `web_search` de l'API Conversations Mistral.
 *
 * Usage : déclenché à la demande par un admin (page `/admin/siret`), jamais
 * automatiquement à la création d'une alerte — chaque appel déclenche une
 * recherche web réelle et un appel IA supplémentaire, les deux ont un coût.
 */

// `import type` uniquement : ce SDK est distribué en ESM pur (son
// package.json n'a pas de champ CJS), et un `import` de valeur statique se
// compile en `require()` sous Jest (tsconfig.jest.json force `module:
// "CommonJS"`), ce qui casse au chargement du module. Le chargement réel se
// fait via `import()` dynamique dans `getClient`, comme dans ai.ts
// (`getMistralClient`) — un import dynamique reste un vrai import ESM même
// depuis un module CommonJS.
import type { Mistral } from "@mistralai/mistralai";

type ConversationStartResponse = Awaited<ReturnType<Mistral["beta"]["conversations"]["start"]>>;
type ConversationOutputEntry = ConversationStartResponse["outputs"][number];

const CONTACT_SEARCH_TIMEOUT_MS = 20_000;
const CONTACT_SEARCH_MODEL = process.env.MISTRAL_MODEL ?? "mistral-small-latest";

export interface CompanyContactResult {
  readonly phone: string | null;
  readonly email: string | null;
  readonly note: string;
  readonly sources: readonly string[];
}

export function isContactSearchConfigured(): boolean {
  return !!process.env.MISTRAL_API_KEY;
}

// Le client est instancié une seule fois et réutilisé (même pattern que ai.ts).
let _clientPromise: Promise<Mistral> | null = null;

function getClient(apiKey: string): Promise<Mistral> {
  if (!_clientPromise) {
    _clientPromise = import("@mistralai/mistralai")
      .then(({ Mistral }) => new Mistral({ apiKey }))
      .catch((err: unknown) => {
        _clientPromise = null;
        throw err;
      });
  }
  return _clientPromise;
}

/** Concatène le texte des chunks `message.output` et relève les URLs citées par le web_search. */
function extractTextAndSources(response: ConversationStartResponse): { text: string; sources: string[] } {
  const sources: string[] = [];
  let text = "";

  for (const entry of response.outputs) {
    if (!isMessageOutput(entry)) continue;

    if (typeof entry.content === "string") {
      text += entry.content;
      continue;
    }

    for (const chunk of entry.content) {
      if (chunk.type === "text" && typeof chunk.text === "string") {
        text += chunk.text;
      } else if (
        chunk.type === "tool_reference" &&
        "url" in chunk &&
        typeof chunk.url === "string"
      ) {
        sources.push(chunk.url);
      }
    }
  }

  return { text, sources };
}

function isMessageOutput(
  entry: ConversationOutputEntry,
): entry is Extract<ConversationOutputEntry, { type?: "message.output" }> {
  return entry.type === "message.output";
}

const FIELD_RE = {
  phone: /TELEPHONE\s*:\s*(.+)/i,
  email: /EMAIL\s*:\s*(.+)/i,
  note:  /NOTE\s*:\s*(.+)/i,
} as const;

function cleanField(raw: string | undefined): string | null {
  if (raw === undefined) return null;
  const value = raw.trim();
  if (value.length === 0) return null;
  if (/^(aucun|inconnu|n\/?a)\b/i.test(value)) return null;
  return value;
}

/**
 * Cherche un téléphone et/ou un email public pour l'entreprise donnée.
 * Ne lève jamais — une recherche échouée renvoie `null`, à l'admin de
 * réessayer ou de chercher manuellement.
 */
export async function findCompanyContact(
  companyName: string,
  companyAddress?: string,
): Promise<CompanyContactResult | null> {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => { controller.abort(); }, CONTACT_SEARCH_TIMEOUT_MS);

  const addressLine = companyAddress !== undefined ? `, adresse connue : "${companyAddress}"` : "";
  const prompt =
    `Recherche sur le web les coordonnées publiques de contact (téléphone et/ou email) ` +
    `de l'entreprise française suivante : "${companyName}"${addressLine}. ` +
    `Ne renvoie que des coordonnées officielles trouvées sur des sources fiables ` +
    `(site officiel de l'entreprise, annuaire-entreprises.data.gouv.fr, societe.com, pagesjaunes.fr). ` +
    `N'invente jamais de numéro ou d'email — si tu n'en trouves pas, réponds "aucun".\n\n` +
    `Réponds STRICTEMENT dans ce format, sans rien d'autre autour :\n` +
    `TELEPHONE: <numéro ou "aucun">\n` +
    `EMAIL: <email ou "aucun">\n` +
    `NOTE: <une phrase en français expliquant la source ou l'absence de résultat>`;

  try {
    const client = await getClient(apiKey);
    const response = await client.beta.conversations.start(
      {
        model: CONTACT_SEARCH_MODEL,
        inputs: [{ role: "user", content: prompt }],
        tools: [{ type: "web_search" }],
      },
      { fetchOptions: { signal: controller.signal } },
    );

    const { text, sources } = extractTextAndSources(response);
    if (text.length === 0) return null;

    return {
      phone:   cleanField(FIELD_RE.phone.exec(text)?.[1]),
      email:   cleanField(FIELD_RE.email.exec(text)?.[1]),
      note:    FIELD_RE.note.exec(text)?.[1]?.trim() ?? text.slice(0, 300).trim(),
      sources,
    };
  } catch (err) {
    console.error("[company-contact] Recherche IA échouée :", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
