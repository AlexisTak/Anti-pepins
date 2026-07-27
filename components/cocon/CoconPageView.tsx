// components/cocon/CoconPageView.tsx
// Rendu commun des pages piliers du cocon sémantique.
//
// Composant serveur : aucun état, aucun effet. Les seuls éléments interactifs
// sont des <details>/<summary> natifs pour la FAQ — accessibles au clavier,
// ouvrables par la recherche du navigateur (Ctrl+F trouve le texte replié
// depuis Chrome 120+), et indexables sans JavaScript.

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Link2,
  MessageSquareWarning,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import { MainLayout } from '@/components/layout';
import { buildCoconJsonLd, type CoconPage } from '@/lib/seo/cocon';

interface CoconPageViewProps {
  readonly page: CoconPage;
}

/**
 * Le contenu injecté est entièrement statique (constantes du dépôt), mais on
 * échappe `<` malgré tout : c'est le seul caractère capable de fermer la balise
 * `<script>` depuis l'intérieur d'une chaîne JSON, et l'échappement coûte zéro.
 */
function serializeJsonLd(node: unknown): string {
  return JSON.stringify(node).replace(/</g, '\\u003c');
}

function formatReviewDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function CoconPageView({ page }: CoconPageViewProps): React.JSX.Element {
  const jsonLd = buildCoconJsonLd(page);

  return (
    <MainLayout>
      <script
        id={`cocon-jsonld-${page.slug}`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      {/* ── FIL D'ARIANE ────────────────────────────────────────────────── */}
      <nav aria-label="Fil d'Ariane" className="border-b border-slate-100 bg-white">
        <ol className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-4 py-3 text-sm text-slate-500 sm:px-6 lg:px-8">
          <li>
            <Link href="/" className="hover:text-brand-700 hover:underline">
              Accueil
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-slate-700" aria-current="page">
            {page.eyebrow}
          </li>
        </ol>
      </nav>

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white py-14 sm:py-18"
        aria-labelledby="cocon-title"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-32 -z-10 mx-auto h-[340px] max-w-4xl rounded-full bg-brand-100/60 blur-3xl"
        />
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {page.eyebrow}
          </span>
          <h1
            id="cocon-title"
            className="text-balance text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl md:text-5xl"
          >
            {page.h1}
          </h1>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-slate-600">{page.lede}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/analyze"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-700 px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              <ScanSearch className="h-5 w-5" aria-hidden="true" />
              Analyser un message
            </Link>
            <Link
              href="/report"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-base font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              <MessageSquareWarning className="h-5 w-5" aria-hidden="true" />
              Signaler une arnaque
            </Link>
          </div>

          <p className="mt-4 text-sm text-slate-500">
            Gratuit, sans inscription. Service de l&apos;association Biscuits IA.
          </p>
        </div>
      </section>

      {/* ── INTRO + PÉDAGOGIE ────────────────────────────────────────────── */}
      <section className="bg-white py-12 sm:py-14" aria-labelledby="cocon-intro-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="cocon-intro-heading" className="sr-only">
            Introduction
          </h2>
          <p className="text-lg leading-relaxed text-slate-700">{page.intro}</p>

          <h2 className="mt-12 text-2xl font-bold text-slate-900 sm:text-3xl">
            {page.pedagogy.title}
          </h2>
          <div className="mt-5 space-y-4">
            {page.pedagogy.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 48)} className="leading-relaxed text-slate-700">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* ── SIGNAUX D'ALERTE ─────────────────────────────────────────────── */}
      <section className="bg-slate-50 py-12 sm:py-16" aria-labelledby="cocon-signals-heading">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2
            id="cocon-signals-heading"
            className="text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            {page.signalsTitle}
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {page.signals.map((signal) => (
              <li
                key={signal.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h3 className="flex items-start gap-2 font-semibold text-slate-900">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-500"
                    aria-hidden="true"
                  />
                  {signal.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{signal.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── EXEMPLES RÉELS ───────────────────────────────────────────────── */}
      <section className="bg-white py-12 sm:py-16" aria-labelledby="cocon-examples-heading">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2
            id="cocon-examples-heading"
            className="text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            {page.examplesTitle}
          </h2>
          <p className="mt-3 text-slate-600">
            Messages réellement reçus, anonymisés. Les adresses ont été neutralisées :
            elles ne sont pas cliquables.
          </p>

          <div className="mt-8 space-y-6">
            {page.examples.map((example) => (
              <article
                key={example.body.slice(0, 48)}
                className="overflow-hidden rounded-xl border border-slate-200 shadow-sm"
              >
                <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                    {example.channel}
                  </span>
                  <span className="text-sm text-slate-600">De : {example.from}</span>
                </header>
                <blockquote className="border-l-4 border-amber-400 bg-amber-50/40 px-5 py-4 text-slate-800">
                  <p className="whitespace-pre-line font-mono text-sm leading-relaxed">
                    {example.body}
                  </p>
                </blockquote>
                <div className="px-5 py-4">
                  <p className="text-sm font-semibold text-slate-900">Ce qui trahit l&apos;arnaque</p>
                  <ul className="mt-2 space-y-1.5">
                    {example.tells.map((tell) => (
                      <li key={tell} className="flex items-start gap-2 text-sm text-slate-600">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                          aria-hidden="true"
                        />
                        <span>{tell}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── ÉTAPES / CONSEILS PRATIQUES ──────────────────────────────────── */}
      <section className="bg-slate-50 py-12 sm:py-16" aria-labelledby="cocon-steps-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="cocon-steps-heading" className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {page.stepsTitle}
          </h2>
          <ol className="mt-8 space-y-5">
            {page.steps.map((step, index) => (
              <li
                key={step.name}
                id={`etape-${index + 1}`}
                className="flex gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">{step.name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────── */}
      <section className="bg-white py-12 sm:py-16" aria-labelledby="cocon-faq-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 id="cocon-faq-heading" className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Questions fréquentes
          </h2>
          <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
            {page.faq.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-left font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2">
                  <h3 className="text-base font-semibold">{item.q}</h3>
                  <span
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-brand-700 transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 pr-8 leading-relaxed text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── MAILLAGE INTERNE ─────────────────────────────────────────────── */}
      <section className="bg-slate-50 py-12 sm:py-16" aria-labelledby="cocon-related-heading">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 id="cocon-related-heading" className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Pour aller plus loin
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {page.related.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
                >
                  <span className="flex items-center gap-2 font-semibold text-brand-800">
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    {link.label}
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-1.5 text-sm text-slate-600">{link.desc}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── CTA FINAL + TRANSPARENCE ─────────────────────────────────────── */}
      <section className="bg-brand-700 py-12 sm:py-14">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Un doute sur un message ? Vérifiez-le maintenant
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-50">
            Collez le SMS, l&apos;e-mail, le lien ou le numéro. Réponse en quelques secondes,
            avec l&apos;explication des signaux détectés.
          </p>
          <Link
            href="/analyze"
            className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-brand-800 shadow-sm transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
          >
            <ScanSearch className="h-5 w-5" aria-hidden="true" />
            Analyser un message suspect
          </Link>
        </div>
      </section>

      <div className="bg-white py-8">
        <div className="mx-auto max-w-3xl px-4 text-sm text-slate-500 sm:px-6 lg:px-8">
          <p>
            Page relue et mise à jour le{' '}
            <time dateTime={page.updated}>{formatReviewDate(page.updated)}</time> par
            l&apos;équipe éditoriale d&apos;Anti-Pépins (association Biscuits IA).{' '}
            <Link href="/transparence" className="text-brand-700 underline hover:text-brand-800">
              Notre méthodologie
            </Link>{' '}
            ·{' '}
            <Link href="/securite" className="text-brand-700 underline hover:text-brand-800">
              Sécurité et données
            </Link>
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
