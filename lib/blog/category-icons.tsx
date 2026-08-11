import type { LucideIcon } from 'lucide-react';
import {
  Baby,
  Banknote,
  Bitcoin,
  Briefcase,
  Camera,
  Compass,
  Copy,
  CreditCard,
  EyeOff,
  Fish,
  Globe,
  Headset,
  Heart,
  Home,
  KeyRound,
  Landmark,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  QrCode,
  Router,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Undo2,
  UserX,
  Users,
  Video,
  Wifi,
} from 'lucide-react';

export interface CategoryMeta {
  readonly label: string;
  readonly icon: LucideIcon;
}

// Taxonomie visuelle des catégories du blog : chaque type d'arnaque a une
// icône et un intitulé lisible. Les slugs viennent du frontmatter MDX
// (`categories:`) et restent en kebab-case technique — cette table est la
// seule couche de présentation, pour ne pas devoir renommer les fichiers de
// contenu à chaque ajustement UI.
const CATEGORY_META: Record<string, CategoryMeta> = {
  'arnaque-ameli': { label: 'Arnaque Ameli / CPAM', icon: Landmark },
  'arnaque-crypto': { label: 'Arnaque crypto', icon: Bitcoin },
  'arnaque-faux-rib': { label: 'Faux RIB', icon: Banknote },
  'arnaque-location-vacances': { label: 'Location de vacances', icon: Home },
  'arnaque-sentimentale': { label: 'Arnaque sentimentale', icon: Heart },
  'arnaques-connues': { label: 'Arnaques connues', icon: ShieldAlert },
  'dark-web': { label: 'Dark web', icon: EyeOff },
  deepfake: { label: 'Deepfake', icon: Video },
  email: { label: 'E-mail', icon: Mail },
  'faux-support': { label: 'Faux support technique', icon: Headset },
  'fraude-carte-bancaire': { label: 'Carte bancaire', icon: CreditCard },
  'fraude-president': { label: 'Fraude au président', icon: Briefcase },
  'ingenierie-sociale': { label: 'Ingénierie sociale', icon: Users },
  'metadonnees-photo': { label: 'Métadonnées photo', icon: Camera },
  mfa: { label: 'Double authentification', icon: KeyRound },
  'mot-de-passe': { label: 'Mots de passe', icon: Lock },
  'paiement-en-ligne': { label: 'Paiement en ligne', icon: ShoppingCart },
  phishing: { label: 'Phishing', icon: Fish },
  'premiers-pas': { label: 'Premiers pas', icon: Compass },
  protection: { label: 'Protection', icon: ShieldCheck },
  'protection-enfant-internet': { label: 'Protection des enfants', icon: Baby },
  quishing: { label: 'QR code (quishing)', icon: QrCode },
  'recuperation-compte': { label: 'Récupération de compte', icon: Undo2 },
  'securiser-navigateur': { label: 'Sécuriser son navigateur', icon: Globe },
  'securite-reseaux-sociaux': { label: 'Réseaux sociaux', icon: Share2 },
  'site-miroir': { label: 'Site miroir', icon: Copy },
  smishing: { label: 'SMS (smishing)', icon: MessageSquare },
  'usurpation-identite': { label: "Usurpation d'identité", icon: UserX },
  vishing: { label: 'Appel (vishing)', icon: Phone },
  vpn: { label: 'VPN', icon: Router },
  'wifi-public': { label: 'Wi-Fi public', icon: Wifi },
};

const FALLBACK_ICON = ShieldAlert;

function humanize(slug: string): string {
  const words = slug.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Résout icône + intitulé lisible pour un slug de catégorie. Retombe sur un
 * intitulé humanisé et une icône générique si le slug n'est pas cartographié
 * (ex. nouvelle catégorie ajoutée dans un MDX sans mise à jour de cette table). */
export function getCategoryMeta(slug: string): CategoryMeta {
  return CATEGORY_META[slug] ?? { label: humanize(slug), icon: FALLBACK_ICON };
}
