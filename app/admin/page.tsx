'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/types/supabase';

type AdminSection = 'contacts' | 'reports' | 'newsletter' | 'temoignages' | 'analyse' | 'volunteers' | 'listes';
type ManagedAdminSection = 'contacts' | 'reports' | 'volunteers';

/** Entrée de liste noire / blanche, telle que renvoyée par `/api/analyze`. */
type ListEntryRow = {
  value: string;
  type: string;
  reason: string;
  addedAt: string;
  addedBy: string;
};

type ListName = 'blacklist' | 'whitelist';
type AdminSelection = { section: ManagedAdminSection; id: number; mode: 'view' | 'reply' };
type ActionState = 'idle' | 'loading' | 'success' | 'error';

type ContactRow = Database['public']['Tables']['contacts']['Row'];
type ReportRow = Database['public']['Tables']['reports']['Row'];
type NewsletterRow = Database['public']['Tables']['newsletter_subscriptions']['Row'];
type TemoignageRow = Database['public']['Tables']['temoignages']['Row'];
type AnalysisRow = Database['public']['Tables']['analysis_history']['Row'];
type VolunteerRow = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  experience: string | null;
  availability: string;
  motivation: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  reviewed: boolean;
  status: string;
};

const ADMIN_SECTION_ENDPOINTS: Record<Exclude<AdminSection, 'listes'>, string> = {
  contacts: '/api/admin/contacts',
  reports: '/api/admin/reports',
  newsletter: '/api/admin/newsletter',
  temoignages: '/api/admin/temoignages',
  analyse: '/api/admin/analysis-history',
  volunteers: '/api/admin/volunteers',
};

const ADMIN_SECTIONS: ReadonlyArray<{ id: AdminSection; label: string }> = [
  { id: 'contacts', label: 'Contacts' },
  { id: 'reports', label: 'Reports' },
  { id: 'listes', label: 'Listes' },
  { id: 'newsletter', label: 'Newsletter' },
  { id: 'temoignages', label: 'Témoignages' },
  { id: 'volunteers', label: 'Bénévoles' },
  { id: 'analyse', label: 'Historique' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatAdminDate(value: string | null | undefined): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('fr-FR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return value;
  }
}

function truncateText(value: string, maxLength: number): string {
  return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value;
}

function getContactReplySubject(contact: ContactRow): string {
  return `Re: ${contact.subject}`;
}

function getReportReplySubject(report: ReportRow): string {
  return `Suite à votre signalement ${report.scam_type}`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function EmptyState({ label }: Readonly<{ label: string }>) {
  return (
    <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
      {label}
    </div>
  );
}

interface AdminRecordPanelProps {
  readonly title: string;
  readonly email: string | null;
  readonly status: string;
  readonly details: string[];
  readonly bodyLabel: string;
  readonly body: string;
  readonly canReply: boolean;
  readonly replyMode: boolean;
  readonly replySubject: string;
  readonly replyMessage: string;
  readonly actionState: ActionState;
  readonly actionMessage: string;
  readonly isDeletePending: boolean;
  readonly onClose: () => void;
  readonly onDelete: () => void;
  readonly onStartReply: () => void;
  readonly onReplySubjectChange: (value: string) => void;
  readonly onReplyMessageChange: (value: string) => void;
  readonly onReplySubmit: () => void;
}

function AdminRecordPanel({
  title,
  email,
  status,
  details,
  bodyLabel,
  body,
  canReply,
  replyMode,
  replySubject,
  replyMessage,
  actionState,
  actionMessage,
  isDeletePending,
  onClose,
  onDelete,
  onStartReply,
  onReplySubjectChange,
  onReplyMessageChange,
  onReplySubmit,
}: AdminRecordPanelProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
            <span className="rounded-full bg-white px-3 py-1 border border-slate-200">Statut : {status}</span>
            <span className="rounded-full bg-white px-3 py-1 border border-slate-200">
              Email : {email ?? 'Aucun email'}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canReply && !replyMode && (
            <button
              type="button"
              onClick={onStartReply}
              className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              Répondre
            </button>
          )}
          <button
            type="button"
            onClick={onDelete}
            disabled={isDeletePending}
            className="rounded-full bg-red-100 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-200 transition-colors disabled:opacity-50"
          >
            {isDeletePending ? 'Suppression…' : 'Supprimer'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-100 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>

      {details.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
          {details.map((detail) => (
            <span key={detail} className="rounded-full bg-white px-3 py-1 border border-slate-200">
              {detail}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{bodyLabel}</p>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{body}</p>
      </div>

      {!canReply && (
        <p className="mt-4 text-sm text-amber-700">
          Aucune adresse email n’est disponible pour répondre à cet élément.
        </p>
      )}

      {replyMode && canReply && (
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-white p-4 space-y-3">
          <p className="text-sm font-semibold text-slate-900">Réponse par email</p>
          <input
            type="text"
            value={replySubject}
            onChange={(e) => onReplySubjectChange(e.target.value)}
            placeholder="Sujet"
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
          <textarea
            value={replyMessage}
            onChange={(e) => onReplyMessageChange(e.target.value)}
            placeholder="Votre réponse"
            rows={7}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onReplySubmit}
              disabled={actionState === 'loading' || !replySubject.trim() || !replyMessage.trim()}
              className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              {actionState === 'loading' ? 'Envoi…' : 'Envoyer la réponse'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-100 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {actionMessage && (
        <p className={`mt-4 text-sm ${actionState === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>
          {actionMessage}
        </p>
      )}
    </div>
  );
}

interface ListTableProps {
  readonly title: string;
  readonly description: string;
  readonly entries: readonly ListEntryRow[];
  readonly emptyLabel: string;
  readonly accent: 'red' | 'emerald';
  readonly listName: ListName;
  readonly pendingKey: string | null;
  readonly onRemove: (value: string) => void;
}

function ListTable({
  title,
  description,
  entries,
  emptyLabel,
  accent,
  listName,
  pendingKey,
  onRemove,
}: ListTableProps): React.JSX.Element {
  const badge =
    accent === 'red'
      ? 'bg-red-50 text-red-700 border-red-200'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-1 flex items-center gap-3">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge}`}>
          {entries.length}
        </span>
      </div>
      <p className="mb-4 text-sm text-slate-500">{description}</p>

      {entries.length === 0 ? (
        <EmptyState label={emptyLabel} />
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm text-slate-700">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="px-4 py-3">Valeur</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Motif</th>
                <th className="px-4 py-3">Ajouté par</th>
                <th className="px-4 py-3">Le</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr
                  key={`${listName}:${entry.value}`}
                  className="border-b border-slate-100 align-top hover:bg-slate-50"
                >
                  <td className="px-4 py-3 break-all font-mono text-xs">{entry.value}</td>
                  <td className="px-4 py-3">{entry.type}</td>
                  <td className="px-4 py-3 text-slate-600">{entry.reason || '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{entry.addedBy}</td>
                  <td className="px-4 py-3 text-slate-500">{formatAdminDate(entry.addedAt)}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onRemove(entry.value)}
                      disabled={pendingKey === `${listName}:${entry.value}:remove`}
                      className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 disabled:opacity-50"
                    >
                      Retirer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [activeSection, setActiveSection] = useState<AdminSection>('reports');
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [newsletterSubscriptions, setNewsletterSubscriptions] = useState<NewsletterRow[]>([]);
  const [temoignages, setTemoignages] = useState<TemoignageRow[]>([]);
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisRow[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerRow[]>([]);
  const [blacklist, setBlacklist] = useState<ListEntryRow[]>([]);
  const [whitelist, setWhitelist] = useState<ListEntryRow[]>([]);
  const [listFormValue, setListFormValue] = useState('');
  const [listFormReason, setListFormReason] = useState('');
  const [listFormTarget, setListFormTarget] = useState<ListName>('blacklist');
  const [listFormState, setListFormState] = useState<ActionState>('idle');
  const [listFormMessage, setListFormMessage] = useState('');
  const [sectionLoading, setSectionLoading] = useState(false);
  const [sectionError, setSectionError] = useState<string | null>(null);
  const [newsletterFormEmail, setNewsletterFormEmail] = useState('');
  const [newsletterFormStatus, setNewsletterFormStatus] = useState<ActionState>('idle');
  const [newsletterFormMessage, setNewsletterFormMessage] = useState('');
  const [selectedAdminItem, setSelectedAdminItem] = useState<AdminSelection | null>(null);
  const [adminReplySubject, setAdminReplySubject] = useState('');
  const [adminReplyMessage, setAdminReplyMessage] = useState('');
  const [adminActionState, setAdminActionState] = useState<ActionState>('idle');
  const [adminActionMessage, setAdminActionMessage] = useState('');
  const [pendingAdminActionKey, setPendingAdminActionKey] = useState<string | null>(null);
  const router = useRouter();

  // Stable browser client — uniquement pour la gestion de session (signOut + onAuthStateChange)
  const authClient = useMemo(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) return null;
    return createBrowserClient(supabaseUrl, supabaseAnonKey);
  }, []);

  // Redirect to login if the session is revoked / refresh token is invalid
  useEffect(() => {
    if (!authClient) return;
    const { data: { subscription } } = authClient.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        router.replace('/admin/login');
      }
    });
    return () => subscription.unsubscribe();
  }, [authClient, router]);

  const handleLogout = useCallback(async (): Promise<void> => {
    if (!authClient) {
      console.error('Supabase URL or Anon Key is missing');
      return;
    }

    await authClient.auth.signOut();
    router.replace('/admin/login');
  }, [authClient, router]);

  const loadSectionData = useCallback(async (section: AdminSection) => {
    setSectionError(null);
    setSectionLoading(true);

    try {
      // Les listes ne vivent pas derrière /api/admin mais derrière /api/analyze,
      // qui les sert en deux actions distinctes.
      if (section === 'listes') {
        const [blRes, wlRes] = await Promise.all([
          fetch('/api/analyze?action=blacklist', { cache: 'no-store' }),
          fetch('/api/analyze?action=whitelist', { cache: 'no-store' }),
        ]);
        const [blPayload, wlPayload] = await Promise.all([blRes.json(), wlRes.json()]);

        if (!blRes.ok || !wlRes.ok) {
          throw new Error(blPayload?.error ?? wlPayload?.error ?? 'Chargement des listes impossible.');
        }

        setBlacklist(blPayload.data ?? []);
        setWhitelist(wlPayload.data ?? []);
        return;
      }

      const response = await fetch(ADMIN_SECTION_ENDPOINTS[section], {
        cache: 'no-store',
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Erreur lors du chargement des données.');
      }

      switch (section) {
        case 'contacts':
          setContacts(payload.data ?? []);
          break;
        case 'reports':
          setReports(payload.data ?? []);
          break;
        case 'newsletter':
          setNewsletterSubscriptions(payload.data ?? []);
          break;
        case 'temoignages':
          setTemoignages(payload.data ?? []);
          break;
        case 'analyse':
          setAnalysisHistory(payload.data ?? []);
          break;
        case 'volunteers':
          setVolunteers(payload.data ?? []);
          break;
      }
    } catch (error) {
      console.error('[AdminPage] loadSectionData error:', error);
      setSectionError(error instanceof Error ? error.message : 'Erreur de chargement.');
    } finally {
      setSectionLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSectionData(activeSection);
  }, [activeSection, loadSectionData]);

  useEffect(() => {
    if (activeSection !== 'contacts' && activeSection !== 'reports') {
      setSelectedAdminItem(null);
      setAdminReplySubject('');
      setAdminReplyMessage('');
      setAdminActionState('idle');
      setAdminActionMessage('');
    }
  }, [activeSection]);

  const handleNewsletterSubmit = useCallback(
    async (e: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      if (!newsletterFormEmail.trim()) return;

      setNewsletterFormStatus('loading');
      setNewsletterFormMessage('');

      try {
        const response = await fetch('/api/admin/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: newsletterFormEmail.trim() }),
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error ?? 'Impossible de créer l’abonnement.');
        }

        setNewsletterFormStatus('success');
        setNewsletterFormMessage(payload.message ?? 'Abonnement créé avec succès.');
        setNewsletterFormEmail('');
        await loadSectionData('newsletter');
      } catch (error) {
        console.error('[AdminPage] handleNewsletterSubmit error:', error);
        setNewsletterFormStatus('error');
        setNewsletterFormMessage(error instanceof Error ? error.message : 'Erreur lors de la création.');
      }
    },
    [newsletterFormEmail, loadSectionData]
  );

  const openContactPanel = useCallback((contact: ContactRow, mode: 'view' | 'reply' = 'view'): void => {
    setSelectedAdminItem({ section: 'contacts', id: contact.id, mode });
    setAdminReplySubject(getContactReplySubject(contact));
    setAdminReplyMessage('');
    setAdminActionState('idle');
    setAdminActionMessage('');
  }, []);

  const openReportPanel = useCallback((report: ReportRow, mode: 'view' | 'reply' = 'view'): void => {
    setSelectedAdminItem({ section: 'reports', id: report.id, mode });
    setAdminReplySubject(getReportReplySubject(report));
    setAdminReplyMessage('');
    setAdminActionState('idle');
    setAdminActionMessage('');
  }, []);

  const closeAdminPanel = useCallback((): void => {
    setSelectedAdminItem(null);
    setAdminReplySubject('');
    setAdminReplyMessage('');
    setAdminActionState('idle');
    setAdminActionMessage('');
  }, []);

  const handleAdminReplySubmit = useCallback(async (): Promise<void> => {
    if (!selectedAdminItem || !adminReplySubject.trim() || !adminReplyMessage.trim()) {
      return;
    }

    const actionKey = `${selectedAdminItem.section}:${selectedAdminItem.id}:reply`;
    setPendingAdminActionKey(actionKey);
    setAdminActionState('loading');
    setAdminActionMessage('');

    try {
      const response = await fetch(`/api/admin/${selectedAdminItem.section}/${selectedAdminItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reply',
          subject: adminReplySubject.trim(),
          message: adminReplyMessage.trim(),
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Impossible d’envoyer la réponse.');
      }

      setAdminActionState('success');
      setAdminActionMessage(payload?.message ?? 'Réponse envoyée.');
      setAdminReplyMessage('');
      setSelectedAdminItem((current) =>
        current ? { ...current, mode: 'view' } : current
      );
      await loadSectionData(selectedAdminItem.section);
    } catch (error) {
      console.error('[AdminPage] handleAdminReplySubmit error:', error);
      setAdminActionState('error');
      setAdminActionMessage(error instanceof Error ? error.message : 'Erreur lors de l’envoi.');
    } finally {
      setPendingAdminActionKey(null);
    }
  }, [adminReplyMessage, adminReplySubject, loadSectionData, selectedAdminItem]);

  /**
   * Confirme un signalement : son statut passe à `confirmed`, et l'API met en
   * liste noire les URLs, emails et numéros qu'il cite.
   *
   * C'est le seul moment où le système apprend de ce qu'on lui signale : sans ce
   * bouton, la boucle de rétroaction reste inatteignable et chaque signalement
   * confirmé est oublié.
   */
  const handleConfirmReport = useCallback(
    async (report: ReportRow): Promise<void> => {
      // Action irréversible et à effet global : ce qui est mis en liste noire
      // déclenche une alerte « danger critique » chez TOUS les utilisateurs.
      const confirmed = confirm(
        `Confirmer le signalement #${report.id} comme une arnaque avérée ?\n\n` +
          `Les liens, adresses et numéros cités dans la description seront ajoutés à la liste noire ` +
          `et déclencheront une alerte pour tous les utilisateurs.`,
      );
      if (!confirmed) return;

      const actionKey = `reports:${report.id}:confirm`;
      setPendingAdminActionKey(actionKey);
      setAdminActionState('loading');
      setAdminActionMessage('');

      try {
        const response = await fetch(`/api/admin/reports/${report.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'confirmed' }),
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error ?? 'Confirmation impossible.');
        }

        setAdminActionState('success');
        setAdminActionMessage(payload?.message ?? 'Signalement confirmé.');
        await loadSectionData('reports');
      } catch (error) {
        console.error('[AdminPage] handleConfirmReport error:', error);
        setAdminActionState('error');
        setAdminActionMessage(
          error instanceof Error ? error.message : 'Erreur lors de la confirmation.',
        );
      } finally {
        setPendingAdminActionKey(null);
      }
    },
    [loadSectionData],
  );

  const handleListSubmit = useCallback(
    async (e: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      const value = listFormValue.trim();
      if (!value) return;

      setListFormState('loading');
      setListFormMessage('');

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'manage-list',
            manageAction: 'add',
            list: listFormTarget,
            value,
            reason: listFormReason.trim() || 'Ajout manuel depuis le panel admin',
          }),
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error ?? 'Ajout impossible.');
        }

        setListFormState('success');
        setListFormMessage(payload?.message ?? 'Entrée ajoutée.');
        setListFormValue('');
        setListFormReason('');
        await loadSectionData('listes');
      } catch (error) {
        console.error('[AdminPage] handleListSubmit error:', error);
        setListFormState('error');
        setListFormMessage(error instanceof Error ? error.message : "Erreur lors de l'ajout.");
      }
    },
    [listFormValue, listFormReason, listFormTarget, loadSectionData],
  );

  const handleListRemove = useCallback(
    async (list: ListName, value: string): Promise<void> => {
      // Retirer une entrée de la liste noire, c'est cesser d'alerter sur une
      // arnaque connue. Retirer une entrée de la liste blanche, c'est risquer
      // d'alerter à tort sur un site officiel. Les deux méritent une confirmation.
      const label = list === 'blacklist' ? 'la liste noire' : 'la liste blanche';
      if (!confirm(`Retirer « ${value} » de ${label} ?`)) return;

      const actionKey = `${list}:${value}:remove`;
      setPendingAdminActionKey(actionKey);
      setListFormState('loading');
      setListFormMessage('');

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'manage-list',
            manageAction: 'remove',
            list,
            value,
          }),
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error ?? 'Suppression impossible.');
        }

        setListFormState('success');
        setListFormMessage(payload?.message ?? 'Entrée retirée.');
        await loadSectionData('listes');
      } catch (error) {
        console.error('[AdminPage] handleListRemove error:', error);
        setListFormState('error');
        setListFormMessage(
          error instanceof Error ? error.message : 'Erreur lors de la suppression.',
        );
      } finally {
        setPendingAdminActionKey(null);
      }
    },
    [loadSectionData],
  );

  const handleAdminDelete = useCallback(
    async (section: ManagedAdminSection, id: number): Promise<void> => {
      const label = section === 'contacts' ? 'ce contact' : 'ce signalement';
      if (!confirm(`Supprimer définitivement ${label} ?`)) {
        return;
      }

      const actionKey = `${section}:${id}:delete`;
      setPendingAdminActionKey(actionKey);
      setAdminActionState('loading');
      setAdminActionMessage('');

      try {
        const response = await fetch(`/api/admin/${section}/${id}`, {
          method: 'DELETE',
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error ?? 'Suppression impossible.');
        }

        setAdminActionState('success');
        setAdminActionMessage(payload?.message ?? 'Élément supprimé.');
        if (selectedAdminItem?.section === section && selectedAdminItem.id === id) {
          setSelectedAdminItem(null);
          setAdminReplySubject('');
          setAdminReplyMessage('');
        }
        await loadSectionData(section);
      } catch (error) {
        console.error('[AdminPage] handleAdminDelete error:', error);
        setAdminActionState('error');
        setAdminActionMessage(error instanceof Error ? error.message : 'Erreur lors de la suppression.');
      } finally {
        setPendingAdminActionKey(null);
      }
    },
    [loadSectionData, selectedAdminItem]
  );

  const selectedContact = selectedAdminItem?.section === 'contacts'
    ? contacts.find((item) => item.id === selectedAdminItem.id) ?? null
    : null;

  const selectedReport = selectedAdminItem?.section === 'reports'
    ? reports.find((item) => item.id === selectedAdminItem.id) ?? null
    : null;

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <header className="px-4 py-4 border-b border-slate-100">
          <h1 className="font-semibold text-slate-900">Anti Pepins Admin</h1>
          <p className="mt-1 text-xs text-slate-500">Modération et listes</p>
        </header>

        <nav aria-label="Sections" className="flex-1 overflow-y-auto p-3 space-y-1">
          {ADMIN_SECTIONS.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => setActiveSection(section.id)}
              aria-current={activeSection === section.id ? 'page' : undefined}
              className={`w-full rounded-xl px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                activeSection === section.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {section.label}
            </button>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3 space-y-1">
          <Link
            href="/admin/stats"
            className="block rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            📊 Statistiques
          </Link>
          <Link
            href="/admin/quiz"
            className="block rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            🎯 Quiz
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full rounded-xl px-4 py-2 text-left text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 bg-white px-6 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {ADMIN_SECTIONS.find((s) => s.id === activeSection)?.label}
          </h2>
          <button
            type="button"
            onClick={() => loadSectionData(activeSection)}
            className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200"
          >
            Actualiser
          </button>
        </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {sectionLoading && (
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 text-slate-500 text-sm text-center">
                Chargement des données…
              </div>
            )}

            {sectionError && (
              <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-red-700 text-sm">
                {sectionError}
              </div>
            )}


            {!sectionLoading && !sectionError && activeSection === 'contacts' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900 mb-4">Contacts</h2>
                {adminActionMessage && activeSection === 'contacts' && (
                  <div className={`mb-4 rounded-2xl p-4 text-sm ${adminActionState === 'error' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                    {adminActionMessage}
                  </div>
                )}
                {selectedContact && (
                  <div className="mb-6">
                    <AdminRecordPanel
                      title={`Contact #${selectedContact.id} — ${selectedContact.fullname}`}
                      email={selectedContact.email}
                      status={selectedContact.status}
                      details={[
                        `Sujet : ${selectedContact.subject}`,
                        `Reçu le : ${formatAdminDate(selectedContact.created_at)}`,
                      ]}
                      bodyLabel="Message reçu"
                      body={selectedContact.message}
                      canReply={true}
                      replyMode={selectedAdminItem?.mode === 'reply'}
                      replySubject={adminReplySubject}
                      replyMessage={adminReplyMessage}
                      actionState={adminActionState}
                      actionMessage=""
                      isDeletePending={pendingAdminActionKey === `contacts:${selectedContact.id}:delete`}
                      onClose={closeAdminPanel}
                      onDelete={() => handleAdminDelete('contacts', selectedContact.id)}
                      onStartReply={() => openContactPanel(selectedContact, 'reply')}
                      onReplySubjectChange={setAdminReplySubject}
                      onReplyMessageChange={setAdminReplyMessage}
                      onReplySubmit={handleAdminReplySubmit}
                    />
                  </div>
                )}
                {contacts.length === 0 ? (
                  <EmptyState label="Aucun message de contact trouvé." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm text-slate-700">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="px-4 py-3">ID</th>
                          <th className="px-4 py-3">Nom</th>
                          <th className="px-4 py-3">Email</th>
                          <th className="px-4 py-3">Sujet</th>
                          <th className="px-4 py-3">Statut</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Message</th>
                          <th className="px-4 py-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {contacts.map((item) => (
                          <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono text-xs text-slate-400">{item.id}</td>
                            <td className="px-4 py-3 font-medium text-slate-900">{item.fullname}</td>
                            <td className="px-4 py-3">{item.email}</td>
                            <td className="px-4 py-3">{item.subject}</td>
                            <td className="px-4 py-3">{item.status}</td>
                            <td className="px-4 py-3">{formatAdminDate(item.created_at)}</td>
                            <td className="px-4 py-3 text-slate-600">{truncateText(item.message, 80)}</td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => openContactPanel(item, 'view')}
                                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
                                >
                                  Voir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openContactPanel(item, 'reply')}
                                  className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-200 transition-colors"
                                >
                                  Répondre
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAdminDelete('contacts', item.id)}
                                  disabled={pendingAdminActionKey === `contacts:${item.id}:delete`}
                                  className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-200 transition-colors disabled:opacity-50"
                                >
                                  Supprimer
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {!sectionLoading && !sectionError && activeSection === 'reports' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900 mb-4">Signalements</h2>
                {adminActionMessage && activeSection === 'reports' && (
                  <div className={`mb-4 rounded-2xl p-4 text-sm ${adminActionState === 'error' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                    {adminActionMessage}
                  </div>
                )}
                {selectedReport && (
                  <div className="mb-6">
                    <AdminRecordPanel
                      title={`Signalement #${selectedReport.id}`}
                      email={selectedReport.contact_email}
                      status={selectedReport.status}
                      details={[
                        `Type : ${selectedReport.scam_type}`,
                        `Incident : ${selectedReport.incident_date}`,
                        `Créé le : ${formatAdminDate(selectedReport.created_at)}`,
                        `Montant : ${selectedReport.amount ?? '—'}`,
                      ]}
                      bodyLabel="Description"
                      body={selectedReport.description}
                      canReply={Boolean(selectedReport.contact_email)}
                      replyMode={selectedAdminItem?.mode === 'reply'}
                      replySubject={adminReplySubject}
                      replyMessage={adminReplyMessage}
                      actionState={adminActionState}
                      actionMessage=""
                      isDeletePending={pendingAdminActionKey === `reports:${selectedReport.id}:delete`}
                      onClose={closeAdminPanel}
                      onDelete={() => handleAdminDelete('reports', selectedReport.id)}
                      onStartReply={() => openReportPanel(selectedReport, 'reply')}
                      onReplySubjectChange={setAdminReplySubject}
                      onReplyMessageChange={setAdminReplyMessage}
                      onReplySubmit={handleAdminReplySubmit}
                    />
                  </div>
                )}
                {reports.length === 0 ? (
                  <EmptyState label="Aucun signalement trouvé." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm text-slate-700">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="px-4 py-3">ID</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Date incident</th>
                          <th className="px-4 py-3">Montant</th>
                          <th className="px-4 py-3">Email</th>
                          <th className="px-4 py-3">Aide</th>
                          <th className="px-4 py-3">Copie</th>
                          <th className="px-4 py-3">Statut</th>
                          <th className="px-4 py-3">Créé le</th>
                          <th className="px-4 py-3">Description</th>
                          <th className="px-4 py-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reports.map((item) => (
                          <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50 align-top">
                            <td className="px-4 py-3 font-mono text-xs text-slate-400">{item.id}</td>
                            <td className="px-4 py-3">{item.scam_type}</td>
                            <td className="px-4 py-3">{item.incident_date}</td>
                            <td className="px-4 py-3">{item.amount ?? '—'}</td>
                            <td className="px-4 py-3 break-all">{item.contact_email ?? '—'}</td>
                            <td className="px-4 py-3">{item.need_help ? 'Oui' : 'Non'}</td>
                            <td className="px-4 py-3">{item.receive_copy ? 'Oui' : 'Non'}</td>
                            <td className="px-4 py-3">{item.status}</td>
                            <td className="px-4 py-3">{formatAdminDate(item.created_at)}</td>
                            <td className="px-4 py-3 text-slate-600">{truncateText(item.description, 120)}</td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => openReportPanel(item, 'view')}
                                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
                                >
                                  Voir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openReportPanel(item, 'reply')}
                                  disabled={!item.contact_email}
                                  className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-200 transition-colors disabled:opacity-50"
                                >
                                  Répondre
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleConfirmReport(item)}
                                  disabled={
                                    item.status === 'confirmed' ||
                                    pendingAdminActionKey === `reports:${item.id}:confirm`
                                  }
                                  title="Confirmer l'arnaque et ajouter les éléments cités à la liste noire"
                                  className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200 transition-colors disabled:opacity-50"
                                >
                                  {item.status === 'confirmed' ? 'Confirmé' : 'Confirmer'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAdminDelete('reports', item.id)}
                                  disabled={pendingAdminActionKey === `reports:${item.id}:delete`}
                                  className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-200 transition-colors disabled:opacity-50"
                                >
                                  Supprimer
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {!sectionLoading && !sectionError && activeSection === 'listes' && (
              <section className="space-y-6">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-900 mb-1">Ajouter une entrée</h2>
                  <p className="mb-4 text-sm text-slate-500">
                    La liste noire déclenche une alerte « danger critique » immédiate chez tous les
                    utilisateurs. La liste blanche court-circuite l&apos;analyse et marque le contenu
                    comme sûr. Le type (URL, email, téléphone) est détecté automatiquement.
                  </p>

                  {listFormMessage && (
                    <div
                      className={`mb-4 rounded-2xl p-4 text-sm ${
                        listFormState === 'error'
                          ? 'border border-red-200 bg-red-50 text-red-700'
                          : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {listFormMessage}
                    </div>
                  )}

                  <form onSubmit={handleListSubmit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
                    <input
                      type="text"
                      value={listFormValue}
                      onChange={(e) => setListFormValue(e.target.value)}
                      placeholder="exemple-arnaque.top ou escroc@mail.com"
                      required
                      className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={listFormReason}
                      onChange={(e) => setListFormReason(e.target.value)}
                      placeholder="Motif (optionnel)"
                      className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                    <select
                      value={listFormTarget}
                      onChange={(e) => setListFormTarget(e.target.value as ListName)}
                      className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    >
                      <option value="blacklist">Liste noire</option>
                      <option value="whitelist">Liste blanche</option>
                    </select>
                    <button
                      type="submit"
                      disabled={listFormState === 'loading' || !listFormValue.trim()}
                      className="rounded-2xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
                    >
                      {listFormState === 'loading' ? 'Ajout…' : 'Ajouter'}
                    </button>
                  </form>
                </div>

                <ListTable
                  title="Liste noire"
                  description="Déclenche une alerte « danger critique » et court-circuite l'analyse."
                  entries={blacklist}
                  emptyLabel="Liste noire vide."
                  accent="red"
                  pendingKey={pendingAdminActionKey}
                  onRemove={(value) => handleListRemove('blacklist', value)}
                  listName="blacklist"
                />

                <ListTable
                  title="Liste blanche"
                  description="Marque le contenu comme sûr sans l'analyser. À réserver aux domaines officiels vérifiés."
                  entries={whitelist}
                  emptyLabel="Liste blanche vide."
                  accent="emerald"
                  pendingKey={pendingAdminActionKey}
                  onRemove={(value) => handleListRemove('whitelist', value)}
                  listName="whitelist"
                />
              </section>
            )}

            {!sectionLoading && !sectionError && activeSection === 'newsletter' && (
              <section className="space-y-6">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-900 mb-4">Créer un abonnement newsletter</h2>
                  <form onSubmit={handleNewsletterSubmit} className="grid gap-3 sm:grid-cols-[1fr_auto]">
                    <input
                      type="email"
                      value={newsletterFormEmail}
                      onChange={(e) => setNewsletterFormEmail(e.target.value)}
                      placeholder="Adresse e-mail"
                      required
                      className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                    <button
                      type="submit"
                      disabled={newsletterFormStatus === 'loading'}
                      className="rounded-2xl bg-emerald-600 px-4 py-3 text-white font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {newsletterFormStatus === 'loading' ? 'En cours…' : 'Créer'}
                    </button>
                  </form>
                  {newsletterFormMessage && (
                    <p className={`text-sm ${newsletterFormStatus === 'error' ? 'text-red-600' : 'text-emerald-600'}`}>
                      {newsletterFormMessage}
                    </p>
                  )}
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-900 mb-4">Abonnements newsletter</h2>
                  {newsletterSubscriptions.length === 0 ? (
                    <EmptyState label="Aucun abonnement trouvé." />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-left text-sm text-slate-700">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="px-4 py-3">Email</th>
                            <th className="px-4 py-3">Actif</th>
                            <th className="px-4 py-3">Abonné le</th>
                            <th className="px-4 py-3">Mis à jour</th>
                          </tr>
                        </thead>
                        <tbody>
                          {newsletterSubscriptions.map((item) => (
                            <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                              <td className="px-4 py-3 break-all">{item.email}</td>
                              <td className="px-4 py-3">{item.is_active ? 'Oui' : 'Non'}</td>
                              <td className="px-4 py-3">{formatAdminDate(item.subscribed_at)}</td>
                              <td className="px-4 py-3">{formatAdminDate(item.updated_at)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            )}

            {!sectionLoading && !sectionError && activeSection === 'temoignages' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900 mb-4">Témoignages</h2>
                {temoignages.length === 0 ? (
                  <EmptyState label="Aucun témoignage trouvé." />
                ) : (
                  <div className="space-y-4">
                    {temoignages.map((item) => (
                      <article key={item.id} className="rounded-3xl border border-slate-100 bg-slate-50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                          <span>{item.prenom}</span>
                          <span>{item.scam_type}</span>
                          <span>{formatAdminDate(item.created_at)}</span>
                        </div>
                        <p className="mt-3 text-slate-700 font-semibold">{truncateText(item.content, 120)}</p>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                          <span>Âge : {item.age}</span>
                          <span>Date incident : {item.incident_date}</span>
                          <span>Statut : {item.status}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {!sectionLoading && !sectionError && activeSection === 'analyse' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900 mb-4">Historique des analyses</h2>
                {analysisHistory.length === 0 ? (
                  <EmptyState label="Aucun historique d’analyse trouvé." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm text-slate-700">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Valeur</th>
                          <th className="px-4 py-3">Types d&apos;Escroquerie</th>
                          <th className="px-4 py-3">Signalé</th>
                          <th className="px-4 py-3">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analysisHistory.map((item) => (
                          <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="px-4 py-3">{item.input_type}</td>
                            <td className="px-4 py-3 break-all">{truncateText(item.input_value, 60)}</td>
                            <td className="px-4 py-3">{item.scam_types?.length ? item.scam_types.join(', ') : '—'}</td>
                            <td className="px-4 py-3">{item.reported ? 'Oui' : 'Non'}</td>
                            <td className="px-4 py-3">{formatAdminDate(item.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {!sectionLoading && !sectionError && activeSection === 'volunteers' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900 mb-4">Candidatures de bénévoles</h2>
                {volunteers.length === 0 ? (
                  <EmptyState label="Aucune candidature de bénévole trouvée." />
                ) : (
                  <div className="space-y-4">
                    {volunteers.map((volunteer) => (
                      <article key={volunteer.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-slate-900">{volunteer.first_name} {volunteer.last_name}</h3>
                            <p className="text-sm text-slate-600 mt-1">
                              <strong>Email:</strong> {volunteer.email} | <strong>Téléphone:</strong> {volunteer.phone}
                            </p>
                            <p className="text-sm text-slate-600 mt-1">
                              <strong>Disponibilité:</strong> {volunteer.availability}
                            </p>
                            {volunteer.experience && (
                              <p className="text-sm text-slate-600 mt-1">
                                <strong>Expérience:</strong> {volunteer.experience}
                              </p>
                            )}
                            <p className="text-sm text-slate-600 mt-2">
                              <strong>Motivation:</strong> {truncateText(volunteer.motivation, 150)}
                            </p>
                            <p className="text-xs text-slate-500 mt-2">
                              {formatAdminDate(volunteer.created_at)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <select
                              value={volunteer.status}
                              onChange={(e) => {
                                const newStatus = e.target.value;
                                fetch('/api/admin/volunteers', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    action: 'update-status',
                                    volunteerId: volunteer.id,
                                    status: newStatus,
                                  }),
                                }).then(() => loadSectionData('volunteers'));
                              }}
                              className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                              <option value="pending">En attente</option>
                              <option value="accepted">Accepté</option>
                              <option value="rejected">Rejeté</option>
                            </select>
                            <button
                              type="button"
                              onClick={async () => {
                                if (confirm('Supprimer cette candidature ?')) {
                                  await fetch(`/api/admin/volunteers?id=${volunteer.id}`, { method: 'DELETE' });
                                  loadSectionData('volunteers');
                                }
                              }}
                              className="text-xs text-red-700 bg-red-100 px-2 py-1.5 rounded-lg hover:bg-red-200 transition-colors"
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
      </main>
    </div>
  );
}
