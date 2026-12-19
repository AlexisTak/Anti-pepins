import type { ScamType } from './types';

const SITE_BASE_URL = 'https://anti-pepins.vercel.app';

export const LEARN_HUB_URL = `${SITE_BASE_URL}/apprendre`;
export const ANALYZE_WEB_URL = `${SITE_BASE_URL}/analyze`;
export const QUIZ_URL = `${SITE_BASE_URL}/quiz`;
export const HELP_URL = `${SITE_BASE_URL}/support`;
export const LEGAL_URL = `${SITE_BASE_URL}/mentions-legales`;

// Fiches du "cocon" SEO du site (app/<slug>/page.tsx) — seuls certains types
// d'arnaque ont une fiche dédiée aujourd'hui. Le reste retombe sur le hub
// Apprendre plutôt qu'un lien mort (plan_mobile.md lot F : "contenu du cocon
// web, en WebView").
const SCAM_TYPE_TO_SLUG: Partial<Record<ScamType, string>> = {
  phishing: 'phishing',
  'fake-website': 'faux-site',
  'tech-support': 'faux-support-technique',
  'fake-delivery': 'arnaque-colis',
};

export function ficheUrlForScamType(scamType: ScamType): string {
  const slug = SCAM_TYPE_TO_SLUG[scamType];
  return slug ? `${SITE_BASE_URL}/${slug}` : LEARN_HUB_URL;
}
