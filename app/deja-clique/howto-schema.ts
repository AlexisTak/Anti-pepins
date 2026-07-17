interface HowToStepInput {
  title: string;
  body: string;
}

export function buildHowToSchema(steps: HowToStepInput[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: "J'ai déjà cliqué — que faire ? Les 6 étapes immédiates",
    description:
      "Les gestes à faire dans l'ordre après avoir cliqué sur un lien suspect : limiter les dégâts, prévenir votre banque et porter plainte.",
    step: steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.title,
      text: s.body,
    })),
  };
}
