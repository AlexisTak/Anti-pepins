// app/securite/page.tsx
// Page « Sécurité » — posture technique et divulgation responsable.
//
// Volontairement distincte de /rgpd (cadre juridique, durées de conservation,
// exercice des droits) et de /transparence (méthode d'analyse, financement,
// limites). Ici : comment la plateforme est protégée, et comment nous
// signaler une faille. Toute affirmation doit être vérifiable dans le dépôt —
// une page sécurité qui promet plus que le code ne fait est un passif.

import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Bot,
  FileCheck2,
  Gauge,
  KeyRound,
  Lock,
  MailWarning,
  ServerCog,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/securite`;
const CONTACT_SECURITE = 'contact@biscuits-ia.com';
const UPDATED = '2026-07-27';

export const metadata: Metadata = {
  title: { absolute: 'Sécurité de la plateforme et de vos données | Anti-Pépins' },
  description:
    "Chiffrement, en-têtes de sécurité, limitation de débit, validation des entrées, séparation des clés : comment Anti-Pépins protège la plateforme, l'API et vos données.",
  keywords: [
    'sécurité anti-pépins',
    'protection des données',
    'divulgation responsable',
    'sécurité api',
    'conservation des données',
  ],
  openGraph: {
    title: 'Sécurité de la plateforme — Anti-Pépins',
    description:
      "Notre posture de sécurité technique, la protection de l'API et la procédure de divulgation responsable.",
    type: 'website',
    url: PAGE_URL,
    siteName: 'Anti-Pépins',
    locale: 'fr_FR',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sécurité de la plateforme — Anti-Pépins',
    description:
      "Notre posture de sécurité technique, la protection de l'API et la procédure de divulgation responsable.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: { 'fr-FR': PAGE_URL, fr: PAGE_URL },
  },
};

interface Measure {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly body: string;
}

const TRANSPORT: readonly Measure[] = [
  {
    icon: Lock,
    title: 'HTTPS partout, HSTS préchargé',
    body: "Tout le trafic est chiffré en TLS. L'en-tête Strict-Transport-Security impose le HTTPS pour deux ans, sous-domaines compris, ce qui supprime la fenêtre d'interception au premier accès.",
  },
  {
    icon: ShieldCheck,
    title: 'Content Security Policy stricte',
    body: "Une CSP restreint les origines autorisées pour les scripts, styles, images, polices et connexions réseau. Les objets externes sont bloqués (object-src 'none') et l'inclusion dans une iframe tierce est interdite (frame-ancestors).",
  },
  {
    icon: FileCheck2,
    title: "En-têtes de durcissement",
    body: "X-Content-Type-Options, Referrer-Policy en strict-origin-when-cross-origin, Permissions-Policy qui désactive caméra, micro et géolocalisation, et X-Frame-Options en DENY sur l'administration.",
  },
];

const APPLICATION: readonly Measure[] = [
  {
    icon: FileCheck2,
    title: 'Validation systématique des entrées',
    body: "Chaque route API suit le même ordre : limitation de débit, contrôle du type de contenu, analyse du corps, validation par schéma, puis écriture. Les balises HTML et les caractères de contrôle sont retirés avant tout stockage.",
  },
  {
    icon: Gauge,
    title: 'Limitation de débit',
    body: "Un compteur à fenêtre glissante, hébergé hors du serveur applicatif, plafonne les appels par clé (adresse IP, ou identifiant d'administrateur sur les routes du panel). Il protège autant contre l'abus que contre le coût d'usage de l'IA.",
  },
  {
    icon: Bot,
    title: 'Filtrage des automates',
    body: "Les formulaires publics sont protégés par un défi anti-robot, complété par une détection de trafic automatisé au niveau de l'hébergeur. Aucun compte n'est requis pour analyser un message : le filtrage porte sur le comportement, pas sur l'identité.",
  },
  {
    icon: KeyRound,
    title: 'Séparation stricte des clés',
    body: "La clé à privilèges élevés de la base de données ne quitte jamais le serveur. Le navigateur n'utilise qu'une clé publique restreinte, encadrée par des politiques d'accès au niveau des tables. L'espace d'administration exige un rôle explicite, vérifié côté serveur à chaque requête.",
  },
];

const API: readonly Measure[] = [
  {
    icon: ServerCog,
    title: 'API mobile versionnée',
    body: "Les routes destinées à l'application mobile sont figées sous une version. Une publication sur les magasins d'applications ne peut pas être corrigée à chaud : rompre un contrat existant casserait les installations en place.",
  },
  {
    icon: KeyRound,
    title: 'Clé applicative et identifiant d\'appareil',
    body: "L'application s'authentifie avec une clé partagée et transmet un identifiant d'appareil aléatoire, utilisé comme clé de limitation. Les adresses IP mobiles étant mutualisées par les opérateurs, limiter uniquement par IP pénaliserait des milliers d'utilisateurs légitimes.",
  },
  {
    icon: Gauge,
    title: 'Quotas sur les clés partenaires',
    body: "Les clés délivrées aux partenaires intégrant notre SDK sont nominatives, révocables et soumises à quota. Une clé compromise est révoquée sans impact sur les autres.",
  },
];

export default function SecuritePage(): React.JSX.Element {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${PAGE_URL}#webpage`,
    url: PAGE_URL,
    name: 'Sécurité de la plateforme et de vos données',
    description:
      "Posture de sécurité technique d'Anti-Pépins : chiffrement, en-têtes, limitation de débit, validation, sécurité de l'API et divulgation responsable.",
    inLanguage: 'fr-FR',
    dateModified: UPDATED,
    isPartOf: { '@id': `${SITE_URL}#website` },
    publisher: {
      '@type': 'Organization',
      name: 'Anti-Pépins',
      url: SITE_URL,
      logo: `${SITE_URL}/logo.webp`,
    },
  };

  return (
    <MainLayout>
      <script
        id="securite-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-b from-slate-50 to-white py-14 sm:py-18">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Sécurité
          </span>
          <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl md:text-5xl">
            Sécurité de la plateforme et de vos données
          </h1>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-slate-600">
            Anti-Pépins reçoit des messages que des victimes potentielles jugent déjà
            sensibles. Cette page décrit les protections réellement en place — pas des
            intentions — et la manière de nous signaler une faille.
          </p>
          <p className="mt-4 text-sm text-slate-500">
            Le cadre juridique, les durées de conservation et l&apos;exercice de vos droits
            sont détaillés sur la page{' '}
            <Link href="/rgpd" className="text-brand-700 underline hover:text-brand-800">
              politique de confidentialité (RGPD)
            </Link>
            . La méthode d&apos;analyse et ses limites sont sur la page{' '}
            <Link href="/transparence" className="text-brand-700 underline hover:text-brand-800">
              transparence
            </Link>
            .
          </p>
        </div>
      </section>

      {/* ── CE QUE DEVIENT UN MESSAGE ANALYSÉ ────────────────────────────── */}
      <section className="bg-white py-14" aria-labelledby="donnees-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="donnees-heading"
            title="Ce que devient un message que vous analysez"
            align="left"
          />
          <div className="space-y-4 leading-relaxed text-slate-700">
            <p>
              Le contenu que vous collez sert à produire votre résultat. Il n&apos;est jamais
              publié, jamais associé à un compte — il n&apos;y a pas de compte — et jamais
              revendu. Aucune donnée n&apos;est cédée à un tiers à des fins publicitaires ou
              de profilage.
            </p>
            <p>
              Les entités techniques extraites du message (adresses web, adresses e-mail,
              numéros de téléphone) peuvent alimenter nos listes de réputation lorsqu&apos;un
              signalement est confirmé. Une règle explicite encadre ce mécanisme : les
              adresses web corroborées par trois signalements indépendants basculent
              automatiquement en liste noire, mais les adresses e-mail et numéros de
              téléphone ne le sont jamais automatiquement — dans le récit d&apos;une victime,
              ses propres coordonnées apparaissent aussi.
            </p>
            <p>
              Lorsque l&apos;analyse par intelligence artificielle est activée, le texte est
              transmis au modèle pour la seule durée du traitement. Si vous préférez ne rien
              transmettre à un tiers, retirez du message ce qui vous identifie avant de le
              coller : le moteur fonctionne parfaitement sur un message expurgé de vos nom,
              adresse ou références de dossier.
            </p>
          </div>
        </div>
      </section>

      {/* ── TRANSPORT & NAVIGATEUR ───────────────────────────────────────── */}
      <MeasureSection
        id="transport-heading"
        title="Transport et protections navigateur"
        measures={TRANSPORT}
        tone="slate"
      />

      {/* ── APPLICATION ──────────────────────────────────────────────────── */}
      <MeasureSection
        id="application-heading"
        title="Protections applicatives"
        measures={APPLICATION}
        tone="white"
      />

      {/* ── API ──────────────────────────────────────────────────────────── */}
      <MeasureSection
        id="api-heading"
        title="Sécurité des API"
        measures={API}
        tone="slate"
      />

      {/* ── DIVULGATION RESPONSABLE ──────────────────────────────────────── */}
      <section className="bg-white py-14" aria-labelledby="disclosure-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="disclosure-heading"
            title="Signaler une faille de sécurité"
            align="left"
          />
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <p className="flex items-start gap-3 text-slate-700">
              <MailWarning className="mt-1 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
              <span>
                Écrivez à{' '}
                <a
                  href={`mailto:${CONTACT_SECURITE}?subject=S%C3%A9curit%C3%A9%20%E2%80%94%20signalement%20de%20vuln%C3%A9rabilit%C3%A9`}
                  className="font-semibold text-brand-700 underline hover:text-brand-800"
                >
                  {CONTACT_SECURITE}
                </a>{' '}
                avec l&apos;objet « Sécurité ». Décrivez la vulnérabilité, les étapes de
                reproduction et l&apos;impact estimé.
              </span>
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-600">
              <li>
                <strong className="text-slate-900">Accusé de réception</strong> sous 5 jours
                ouvrés.
              </li>
              <li>
                <strong className="text-slate-900">Correction</strong> puis publication
                coordonnée : nous vous tenons informé et vous créditons si vous le souhaitez.
              </li>
              <li>
                <strong className="text-slate-900">Engagement</strong> : aucune poursuite
                engagée contre une recherche menée de bonne foi, sans exfiltration de données,
                sans dégradation de service et sans accès aux données d&apos;autrui.
              </li>
            </ul>
            <p className="mt-5 text-sm text-slate-600">
              Hors périmètre : les rapports d&apos;analyseurs automatiques sans impact
              démontré, l&apos;absence d&apos;en-têtes purement informatifs, et les problèmes
              affectant des services tiers que nous ne contrôlons pas. Le fichier{' '}
              <a
                href="/.well-known/security.txt"
                className="text-brand-700 underline hover:text-brand-800"
              >
                security.txt
              </a>{' '}
              reprend ces informations au format lisible par un outil.
            </p>
          </div>

          <p className="mt-8 text-sm text-slate-500">
            Le code de la plateforme est public :{' '}
            <a
              href="https://github.com/AlexisTak/Anti-pepins"
              rel="noopener noreferrer"
              target="_blank"
              className="text-brand-700 underline hover:text-brand-800"
            >
              github.com/AlexisTak/Anti-pepins
            </a>
            . Les affirmations de cette page sont vérifiables dans le dépôt.
          </p>

          <p className="mt-6 text-sm text-slate-500">
            Page mise à jour le{' '}
            <time dateTime={UPDATED}>27 juillet 2026</time> · Association Biscuits IA.
          </p>
        </div>
      </section>
    </MainLayout>
  );
}

interface MeasureSectionProps {
  readonly id: string;
  readonly title: string;
  readonly measures: readonly Measure[];
  readonly tone: 'white' | 'slate';
}

function MeasureSection({
  id,
  title,
  measures,
  tone,
}: MeasureSectionProps): React.JSX.Element {
  return (
    <section
      className={tone === 'white' ? 'bg-white py-14' : 'bg-slate-50 py-14'}
      aria-labelledby={id}
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <SectionHeader id={id} title={title} align="left" />
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {measures.map((measure) => {
            const Icon = measure.icon;
            return (
              <li
                key={measure.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold text-slate-900">{measure.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{measure.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
