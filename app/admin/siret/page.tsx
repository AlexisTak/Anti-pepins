'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  Search,
} from 'lucide-react';

interface SiretAlert {
  id: string;
  analysisId: string;
  siren: string;
  siret?: string;
  companyName: string;
  companyAddress?: string;
  legalForm?: string;
  creationDate?: string;
  claimedName: string;
  similarity: number;
  contacted: boolean;
  notes: string | null;
  createdAt: string;
  foundPhone: string | null;
  foundEmail: string | null;
  contactSearchNote: string | null;
  contactSources: string[] | null;
  contactSearchedAt: string | null;
}

function SiretShell({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="min-h-screen bg-slate-50 p-6 sm:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700"
            >
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Analyse SIRET</h1>
              <p className="text-sm text-slate-500">
                Entreprises réelles dont l&apos;identité circule dans une arnaque
              </p>
            </div>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Retour à l&apos;admin
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}

// Le téléphone, l'email et les sources viennent d'un texte libre généré par
// un modèle IA (recherche web) : jamais de confiance a priori avant de les
// rendre cliquables dans le panneau admin. Un `href` non validé ouvre la
// porte à un schéma `javascript:`/`data:` injecté par un résultat de
// recherche compromis ou une hallucination du modèle.
function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

const PHONE_RE = /^[+()\d\s.-]{4,25}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlausiblePhone(value: string): boolean {
  return PHONE_RE.test(value);
}

function isPlausibleEmail(value: string): boolean {
  return EMAIL_RE.test(value);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SiretAlertsPage(): React.JSX.Element {
  const [alerts, setAlerts] = useState<SiretAlert[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [contactSearchConfigured, setContactSearchConfigured] = useState(true);
  const [searchingId, setSearchingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/admin/siret-alerts');
        if (!res.ok) throw new Error(`Échec du chargement (HTTP ${res.status})`);
        const json = await res.json();
        setAlerts(json.data);
        setContactSearchConfigured(json.contactSearchConfigured !== false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur inconnue');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const findContact = useCallback(async (id: string) => {
    setSearchingId(id);
    try {
      const res = await fetch(`/api/admin/siret-alerts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'find-contact' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Recherche échouée');

      setAlerts((prev) =>
        prev?.map((a) =>
          a.id === id
            ? {
                ...a,
                foundPhone: json.data.phone,
                foundEmail: json.data.email,
                contactSearchNote: json.data.note,
                contactSources: json.data.sources,
                contactSearchedAt: new Date().toISOString(),
              }
            : a,
        ) ?? null,
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Recherche échouée');
    } finally {
      setSearchingId(null);
    }
  }, []);

  const toggleContacted = useCallback(async (id: string, contacted: boolean) => {
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/siret-alerts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contacted }),
      });
      if (!res.ok) throw new Error('Échec de la mise à jour');
      setAlerts((prev) => prev?.map((a) => (a.id === id ? { ...a, contacted } : a)) ?? null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Échec de la mise à jour');
    } finally {
      setSavingId(null);
    }
  }, []);

  const saveNotes = useCallback(async (id: string) => {
    const notes = drafts[id] ?? '';
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/siret-alerts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
      if (!res.ok) throw new Error('Échec de la sauvegarde');
      setAlerts((prev) => prev?.map((a) => (a.id === id ? { ...a, notes } : a)) ?? null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Échec de la sauvegarde');
    } finally {
      setSavingId(null);
    }
  }, [drafts]);

  if (loading) {
    return (
      <SiretShell>
        <div className="flex items-center justify-center gap-3 rounded-2xl border-2 border-slate-200 bg-white p-12 text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" aria-hidden="true" />
          <span className="font-semibold">Chargement…</span>
        </div>
      </SiretShell>
    );
  }

  if (error) {
    return (
      <SiretShell>
        <div role="alert" className="flex items-start gap-3 rounded-lg border-l-4 border-red-400 bg-red-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <p className="text-red-900">
            <strong>Erreur&nbsp;:</strong> {error}
          </p>
        </div>
      </SiretShell>
    );
  }

  if (!alerts || alerts.length === 0) {
    return (
      <SiretShell>
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center font-semibold text-slate-600">
          Aucune alerte d&apos;usurpation SIRET/SIREN pour le moment.
        </div>
      </SiretShell>
    );
  }

  return (
    <SiretShell>
      {!contactSearchConfigured && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border-l-4 border-amber-400 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <p className="text-amber-900">
            La recherche de contact par IA n&apos;est pas configurée (variable{' '}
            <code className="rounded bg-amber-100 px-1">MISTRAL_API_KEY</code> manquante).
          </p>
        </div>
      )}

      <div className="space-y-4">
        {alerts.map((a) => {
          const hasSearched = a.contactSearchedAt !== null;
          const draft = drafts[a.id] ?? a.notes ?? '';

          return (
            <div key={a.id} className="rounded-2xl border-2 border-slate-200 bg-white p-6">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-slate-900">{a.companyName}</p>
                  <p className="text-sm text-slate-500">
                    SIREN {a.siren}
                    {a.siret ? ` · SIRET ${a.siret}` : ''}
                    {a.legalForm ? ` · Forme juridique ${a.legalForm}` : ''}
                  </p>
                  {a.companyAddress && (
                    <p className="text-sm text-slate-500">{a.companyAddress}</p>
                  )}
                </div>
                <label className="flex shrink-0 items-center gap-2 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={a.contacted}
                    disabled={savingId === a.id}
                    onChange={(e) => toggleContacted(a.id, e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  {a.contacted ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Contactée
                    </span>
                  ) : (
                    'Contactée ?'
                  )}
                </label>
              </div>

              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                <strong>Usurpation détectée :</strong> le numéro a été présenté sous le nom{' '}
                <strong>« {a.claimedName} »</strong> ({a.similarity}% de similarité avec le nom
                officiel) — signalé le {formatDate(a.createdAt)}.
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-700">Contact de l&apos;entreprise</p>
                  <button
                    type="button"
                    onClick={() => findContact(a.id)}
                    disabled={searchingId === a.id || !contactSearchConfigured}
                    className="inline-flex items-center gap-1.5 rounded-md bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {searchingId === a.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {hasSearched ? 'Rechercher à nouveau' : 'Rechercher contact (IA)'}
                  </button>
                </div>

                {hasSearched ? (
                  <div className="space-y-2 text-sm">
                    {a.foundPhone && (
                      <p className="flex items-center gap-2 font-semibold text-slate-900">
                        <Phone className="h-4 w-4 text-brand-600" aria-hidden="true" />
                        {isPlausiblePhone(a.foundPhone) ? (
                          <a href={`tel:${a.foundPhone}`} className="hover:underline">
                            {a.foundPhone}
                          </a>
                        ) : (
                          a.foundPhone
                        )}
                      </p>
                    )}
                    {a.foundEmail && (
                      <p className="flex items-center gap-2 font-semibold text-slate-900">
                        <Mail className="h-4 w-4 text-brand-600" aria-hidden="true" />
                        {isPlausibleEmail(a.foundEmail) ? (
                          <a href={`mailto:${a.foundEmail}`} className="hover:underline">
                            {a.foundEmail}
                          </a>
                        ) : (
                          a.foundEmail
                        )}
                      </p>
                    )}
                    {!a.foundPhone && !a.foundEmail && (
                      <p className="text-slate-500">Aucun contact public trouvé.</p>
                    )}
                    {a.contactSearchNote && (
                      <p className="text-xs text-slate-500">{a.contactSearchNote}</p>
                    )}
                    {a.contactSources && a.contactSources.filter(isSafeHttpUrl).length > 0 && (
                      <ul className="flex flex-wrap gap-2 text-xs">
                        {a.contactSources.filter(isSafeHttpUrl).map((src) => (
                          <li key={src}>
                            <a
                              href={src}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand-600 hover:underline"
                            >
                              {new URL(src).hostname}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    Pas encore de recherche — l&apos;annuaire SIRENE ne fournit ni téléphone ni
                    email.
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label htmlFor={`notes-${a.id}`} className="mb-1 block text-xs font-semibold text-slate-600">
                  Notes internes
                </label>
                <div className="flex gap-2">
                  <textarea
                    id={`notes-${a.id}`}
                    rows={2}
                    value={draft}
                    onChange={(e) => setDrafts((d) => ({ ...d, [a.id]: e.target.value }))}
                    className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-200"
                  />
                  <button
                    type="button"
                    onClick={() => saveNotes(a.id)}
                    disabled={savingId === a.id}
                    className="shrink-0 rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    Enregistrer
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </SiretShell>
  );
}
