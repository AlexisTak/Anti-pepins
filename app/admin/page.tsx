'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import { useAdminChat } from '@/hooks/useAdminChat';
import { SENDER_ROLE, type ChatMessage, type AdminChatSession } from '@/types/chat';
import type { Database } from '@/types/supabase';

type AdminSection = 'chat' | 'contacts' | 'reports' | 'newsletter' | 'temoignages' | 'analyse' | 'volunteers';
type ManagedAdminSection = 'contacts' | 'reports' | 'volunteers';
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

const ADMIN_SECTION_ENDPOINTS: Record<Exclude<AdminSection, 'chat'>, string> = {
  contacts: '/api/admin/contacts',
  reports: '/api/admin/reports',
  newsletter: '/api/admin/newsletter',
  temoignages: '/api/admin/temoignages',
  analyse: '/api/admin/analysis-history',
  volunteers: '/api/admin/volunteers',
};

const ADMIN_SECTIONS: ReadonlyArray<{ id: AdminSection; label: string }> = [
  { id: 'chat', label: 'Chat' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'reports', label: 'Reports' },
  { id: 'newsletter', label: 'Newsletter' },
  { id: 'temoignages', label: 'Témoignages' },
  { id: 'volunteers', label: 'Bénévoles' },
  { id: 'analyse', label: 'Historique' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function downloadSession(session: AdminChatSession): void {
  const lines = session.messages.map((msg) => {
    const time = new Date(msg.timestamp).toLocaleString('fr-FR');
    const who = msg.sender === SENDER_ROLE.ADMIN ? 'Bénévole' : 'Visiteur';
    return `[${time}] ${who} : ${msg.text}`;
  });

  const content = [
    `Conversation — Session ${session.sessionId}`,
    `Exportée le ${new Date().toLocaleString('fr-FR')}`,
    '─'.repeat(60),
    ...lines,
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `conversation-${session.sessionId.slice(0, 12)}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadAllSessions(sessions: Map<string, AdminChatSession>): void {
  const sessionBlocks = Array.from(sessions.values())
    .sort((a, b) => new Date(a.lastActivity).getTime() - new Date(b.lastActivity).getTime())
    .map((session) => {
      const messages = session.messages.map((msg) => {
        const time = new Date(msg.timestamp).toLocaleString('fr-FR');
        const who = msg.sender === SENDER_ROLE.ADMIN ? 'Bénévole' : 'Visiteur';
        return `[${time}] ${who} : ${msg.text}`;
      });
      return [
        `\n${'═'.repeat(60)}`,
        `Session ${session.sessionId}`,
        '═'.repeat(60),
        ...messages,
      ].join('\n');
    });

  const content = [
    `Export complet — ${sessions.size} conversation(s)`,
    `Exporté le ${new Date().toLocaleString('fr-FR')}`,
    ...sessionBlocks,
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `conversations-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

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

interface ConnectionBadgeProps {
  readonly isConnected: boolean;
}

function ConnectionBadge({ isConnected }: ConnectionBadgeProps) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`w-2 h-2 rounded-full ${
          isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
        }`}
      />
      <span className="text-xs font-medium text-slate-500">
        {isConnected ? 'Connecté' : 'Reconnexion…'}
      </span>
    </div>
  );
}

interface SessionItemProps {
  readonly session: AdminChatSession;
  readonly isActive: boolean;
  readonly onClick: (sessionId: string) => void;
  readonly onDownload: (session: AdminChatSession) => void;
}

function SessionItem({ session, isActive, onClick, onDownload }: SessionItemProps) {
  const lastMessage = session.messages.at(-1);
  const time = lastMessage
    ? new Date(lastMessage.timestamp).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const handleClick = useCallback(() => {
    onClick(session.sessionId);
  }, [onClick, session.sessionId]);

  const handleDownload = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onDownload(session);
    },
    [onDownload, session]
  );

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`w-full text-left px-4 py-3 border-b border-slate-100 hover:bg-slate-50 transition-colors group ${
        isActive ? 'bg-emerald-50 border-l-2 border-l-emerald-500' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-mono text-slate-400 truncate">
          {session.sessionId.slice(0, 12)}…
        </span>
        <div className="flex items-center gap-2 shrink-0 ml-2">
          <span className="text-xs text-slate-400">{time}</span>
          {session.messages.length > 0 && (
            // Bouton natif pour éviter l'erreur d'accessibilité role="button"
            <button
              type="button"
              onClick={handleDownload}
              aria-label="Télécharger la conversation"
              className="text-slate-300 hover:text-emerald-500 transition-colors opacity-0 group-hover:opacity-100 leading-none"
            >
              ↓
            </button>
          )}
        </div>
      </div>
      <p className="text-sm text-slate-700 truncate">
        {lastMessage?.text ?? 'Nouvelle conversation'}
      </p>
      {session.isUserTyping && (
        <p className="text-xs text-emerald-500 mt-1">est en train d&apos;écrire…</p>
      )}
    </button>
  );
}

interface MessageBubbleProps {
  readonly message: ChatMessage;
}

function MessageBubble({ message }: MessageBubbleProps) {
  const isAdmin = message.sender === SENDER_ROLE.ADMIN;
  const time = new Date(message.timestamp).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-sm px-4 py-2 rounded-2xl text-sm ${
          isAdmin
            ? 'bg-emerald-600 text-white rounded-br-sm'
            : 'bg-slate-100 text-slate-900 rounded-bl-sm'
        }`}
      >
        <p className="leading-relaxed">{message.text}</p>
        <p className={`text-xs mt-1 ${isAdmin ? 'text-emerald-200' : 'text-slate-400'}`}>
          {time}
        </p>
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-slate-100 px-4 py-3 rounded-2xl rounded-bl-sm">
        <div className="flex gap-1 items-center">
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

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

// ─── Sécurité : Logs uploads refusés ──────────────────────────────────────
function SecurityLogPanel() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze?action=seclog');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Erreur chargement logs');
      setLogs(data.data ?? data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLogs(); }, []);

  return (
    <div className="p-4 border rounded-xl bg-white mt-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-bold text-lg">Logs sécurité (uploads refusés)</h2>
        <button
          className="px-3 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 text-sm"
          onClick={fetchLogs}
          disabled={loading}
        >
          Rafraîchir
        </button>
      </div>
      {error && <div className="text-red-600 mb-2">{error}</div>}
      {loading ? (
        <div>Chargement…</div>
      ) : logs.length === 0 ? (
        <div className="text-slate-400">Aucune tentative bloquée</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs border">
            <thead>
              <tr className="bg-slate-100">
                <th className="p-2 border">Date</th>
                <th className="p-2 border">Nom</th>
                <th className="p-2 border">Raison</th>
                <th className="p-2 border">Type</th>
                <th className="p-2 border">Taille</th>
                <th className="p-2 border">IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log, i) => (
                <tr key={log.id || i}>
                  <td className="p-2 border">{formatAdminDate(log.created_at)}</td>
                  <td className="p-2 border">{log.target}</td>
                  <td className="p-2 border">{log.details?.reason || '-'}</td>
                  <td className="p-2 border">{log.details?.type || '-'}</td>
                  <td className="p-2 border">{log.details?.size ? `${log.details.size} o` : '-'}</td>
                  <td className="p-2 border">{log.ip_address || '-'}</td>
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
  const [activeSection, setActiveSection] = useState<AdminSection>('chat');
  const [replyValue, setReplyValue] = useState('');
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [newsletterSubscriptions, setNewsletterSubscriptions] = useState<NewsletterRow[]>([]);
  const [temoignages, setTemoignages] = useState<TemoignageRow[]>([]);
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisRow[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerRow[]>([]);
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
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const {
    sessions,
    activeSessionId,
    isConnected,
    setActiveSession,
    replyToSession,
    notifyTyping,
    clearSessions,
  } = useAdminChat();

  const activeSession = activeSessionId ? sessions.get(activeSessionId) : undefined;
  const sessionList = Array.from(sessions.values()).sort(
    (a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime()
  );

  const sessionCountLabel = (() => {
    if (sessionList.length === 0) return 'Aucune conversation active';
    const plural = sessionList.length > 1 ? 's' : '';
    return `${sessionList.length} conversation${plural} active${plural}`;
  })();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages]);

  const handleLogout = useCallback(async (): Promise<void> => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('Supabase URL or Anon Key is missing');
      return;
    }

    const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
    await supabase.auth.signOut();
    router.replace('/admin/login');
  }, [router]);

  const handleClearSessions = useCallback((): void => {
    if (confirm('Vider tout l\'historique des conversations ?')) {
      clearSessions();
    }
  }, [clearSessions]);

  const handleDownloadAll = useCallback((): void => {
    downloadAllSessions(sessions);
  }, [sessions]);

  const loadSectionData = useCallback(async (section: Exclude<AdminSection, 'chat' | 'stats'>) => {
    setSectionError(null);
    setSectionLoading(true);

    try {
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
    if (activeSection !== 'chat') {
      loadSectionData(activeSection);
    }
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

  const handleSubmit = useCallback(
    async (e: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      if (!activeSessionId || !replyValue.trim()) return;

      const text = replyValue.trim();
      setReplyValue('');
      await replyToSession(activeSessionId, text);
    },
    [activeSessionId, replyValue, replyToSession]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>): void => {
      setReplyValue(e.target.value);
      if (activeSessionId) notifyTyping(activeSessionId);
    },
    [activeSessionId, notifyTyping]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        e.currentTarget.form?.requestSubmit();
      }
    },
    []
  );

  const handleDownloadSession = useCallback((session: AdminChatSession): void => {
    downloadSession(session);
  }, []);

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
      <aside className="w-72 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <header className="px-4 py-4 border-b border-slate-100">
          <div className="flex items-center justify-between mb-5">
            <h1 className="font-semibold text-slate-900">Anti Pepins Admin</h1>
            <ConnectionBadge isConnected={isConnected} />
          </div>
          <p className="text-sm text-slate-700 mb-6">{sessionCountLabel}</p>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {sessions.size > 0 && (
              <button
                type="button"
                onClick={handleDownloadAll}
                className="text-xs text-slate-800 bg-emerald-100 px-2 py-1.5 rounded-lg hover:bg-emerald-200 transition-colors"
              >
                ↓ Tout exporter
              </button>
            )}
            <Link
              href="/admin/stats"
              className="text-xs text-slate-800 bg-slate-100 px-2 py-1.5 rounded-lg hover:bg-slate-200 transition-colors"
            >
              📊 Stats
            </Link>
            <Link
              href="/admin/quiz"
              className="text-xs text-slate-800 bg-slate-100 px-2 py-1.5 rounded-lg hover:bg-slate-200 transition-colors"
            >
              🎯 Quiz
            </Link>
            {sessions.size > 0 && (
              <button
                type="button"
                onClick={handleClearSessions}
                className="text-xs text-slate-800 bg-red-100 px-2 py-1.5 rounded-lg hover:bg-red-200 transition-colors"
              >
                Vider
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs text-slate-800 bg-slate-100 px-2 py-1.5 rounded-lg hover:bg-slate-200 transition-colors ml-auto"
            >
              Déconnexion
            </button>
          </div>
        </header>

        <nav aria-label="Liste des conversations" className="flex-1 overflow-y-auto">
          {sessionList.length === 0 ? (
            <EmptyState label="En attente de visiteurs…" />
          ) : (
            sessionList.map((session) => (
              <SessionItem
                key={session.sessionId}
                session={session}
                isActive={session.sessionId === activeSessionId}
                onClick={setActiveSession}
                onDownload={handleDownloadSession}
              />
            ))
          )}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="px-6 py-3 bg-white border-b border-slate-100 flex flex-wrap items-center gap-2">
          {ADMIN_SECTIONS.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => setActiveSection(section.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                activeSection === section.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {section.label}
            </button>
          ))}
          {activeSection !== 'chat' && (
            <button
              type="button"
              onClick={() => loadSectionData(activeSection)}
              className="ml-auto rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
            >
              Actualiser
            </button>
          )}
        </div>

        {activeSection === 'chat' ? (
          activeSession ? (
            <>
              <header className="px-6 py-4 bg-white border-b border-slate-100 shrink-0">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-xs text-slate-400">
                      Session {activeSession.sessionId}
                    </p>
                    {activeSession.isUserTyping && (
                      <p className="text-xs text-emerald-500 mt-0.5">
                        L'utilisateur est en train d'écrire…
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-slate-400">
                      {activeSession.messages.length} message
                      {activeSession.messages.length > 1 ? 's' : ''}
                    </span>
                    {activeSession.messages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => downloadSession(activeSession)}
                        className="text-xs text-slate-800 bg-slate-100 px-2 py-1.5 rounded-lg hover:bg-slate-200 transition-colors"
                      >
                        ↓ Exporter
                      </button>
                    )}
                  </div>
                </div>
              </header>

              <div
                role="log"
                aria-live="polite"
                aria-label="Messages de la conversation"
                className="flex-1 overflow-y-auto px-6 py-4 space-y-3"
              >
                {activeSession.messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
                {activeSession.isUserTyping && <TypingIndicator />}
                <div ref={messagesEndRef} />
              </div>

              <div className="px-6 py-4 bg-white border-t border-slate-100 shrink-0">
                <form onSubmit={handleSubmit} className="flex gap-3" noValidate>
                  <textarea
                    value={replyValue}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Répondre… (Entrée pour envoyer, Maj+Entrée pour sauter une ligne)"
                    maxLength={2000}
                    rows={2}
                    aria-label="Réponse"
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-slate-900 text-sm placeholder:text-slate-400 transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!replyValue.trim()}
                    aria-label="Envoyer la réponse"
                    className="px-5 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors self-end"
                  >
                    Envoyer
                  </button>
                </form>
              </div>
            </>
          ) : (
            <EmptyState label="Sélectionnez une conversation pour répondre" />
          )
        ) : (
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
                          <th className="px-4 py-3">Types d&apos;arnaque</th>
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
        )}
      </main>
    </div>
  );
}
