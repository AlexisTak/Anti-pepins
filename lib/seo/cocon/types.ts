// lib/seo/cocon/types.ts
// Modèle de contenu des pages « piliers » du cocon sémantique.
//
// Distinction volontaire avec `app/resources/guides.ts` et le blog :
//   - une page pilier répond à une intention *transactionnelle* (« je veux
//     vérifier ce message maintenant ») et pousse vers /analyze ;
//   - un guide / article répond à une intention *informationnelle* (« comment
//     ça marche ») et se trouve en aval du maillage.
// Elles ne doivent donc jamais reprendre le même angle : la page pilier
// synthétise et oriente, le cluster détaille. C'est ce qui évite la
// cannibalisation et les pages quasi dupliquées.

/** Question/réponse alimentant la section FAQ et le schema `FAQPage`. */
export interface CoconFaq {
  readonly q: string;
  readonly a: string;
}

/** Signal d'alerte : un titre court + son explication. */
export interface CoconSignal {
  readonly title: string;
  readonly text: string;
}

/** Exemple réel anonymisé, affiché comme une carte « message reçu ». */
export interface CoconExample {
  /** Canal d'arrivée : « SMS », « E-mail », « Appel »… */
  readonly channel: string;
  /** Expéditeur affiché tel que la victime le voit. */
  readonly from: string;
  /** Corps du message, verbatim (fautes comprises : ce sont des indices). */
  readonly body: string;
  /** Ce qui trahit l'arnaque dans cet exemple précis. */
  readonly tells: readonly string[];
}

/** Étape d'action, alimentant aussi le schema `HowTo`. */
export interface CoconStep {
  readonly name: string;
  readonly text: string;
}

/** Lien de maillage interne sortant (vers un cluster ou une autre page pilier). */
export interface CoconLink {
  readonly href: string;
  readonly label: string;
  readonly desc: string;
}

export interface CoconPage {
  /** Segment d'URL, sans slash. */
  readonly slug: string;
  /** Micro-label affiché au-dessus du H1. */
  readonly eyebrow: string;
  /** H1 de la page (unique sur le site). */
  readonly h1: string;
  /** `<title>` complet, sans le suffixe de marque. */
  readonly metaTitle: string;
  readonly metaDescription: string;
  readonly keywords: readonly string[];
  /** Sous-titre du hero, une à deux phrases. */
  readonly lede: string;
  /** Intro SEO : le premier paragraphe de contenu réel. */
  readonly intro: string;
  /** Bloc pédagogique : comment l'arnaque / la vérification fonctionne. */
  readonly pedagogy: {
    readonly title: string;
    readonly paragraphs: readonly string[];
  };
  readonly signalsTitle: string;
  readonly signals: readonly CoconSignal[];
  readonly examplesTitle: string;
  readonly examples: readonly CoconExample[];
  readonly stepsTitle: string;
  readonly steps: readonly CoconStep[];
  readonly faq: readonly CoconFaq[];
  readonly related: readonly CoconLink[];
  /** Date ISO de dernière revue éditoriale (affichée + `dateModified`). */
  readonly updated: string;
}
