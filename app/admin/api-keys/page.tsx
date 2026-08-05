'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import {
  ArrowLeft,
  Copy,
  Key,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { endAdminSessionFromClient } from '@/hooks/useAdminSessionHeartbeat';
import type { Database } from '@/types/supabase';

type ApiKeyRow = Database['public']['Tables']['api_keys']['Row'];

// ─── Types ────────────────────────────────────────────────────────────────────

interface ApiKeyWithUsage extends ApiKeyRow {
  usagePercentDaily: number;
  usagePercentMonthly: number;
  isActive: boolean;
  isExpired: boolean;
}

interface NewKeyResult {
  key: string; // clé en clair (à montrer une seule fois)
  stored: ApiKeyRow;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatApiKeyDate(value: string | null | undefined): string {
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

function formatDateOnly(value: string | null | undefined): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return value;
  }
}

/**
 * Calcule le pourcentage d'usage quotidien/mensuel.
 */
function calculateUsagePercent(used: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

/**
 * Génère un ID lisible pour les clés API.
 */
function generateKeyId(): string {
  return `ap_sk_${Math.random().toString(36).slice(2, 8)}${Math.random().toString(36).slice(2, 6)}`;
}

// ─── Composants UI ────────────────────────────────────────────────────────────

function EmptyState({ label, icon: Icon }: { label: string; icon: React.ElementType }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
      <Icon className="h-12 w-12 mb-4 opacity-50" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

interface StatusBadgeProps {
  active: boolean;
  expired: boolean;
}

function StatusBadge({ active, expired }: StatusBadgeProps) {
  if (expired) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Expirée
      </span>
    );
  }
  if (active) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
        <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Active
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Révoquée
      </span>
  );
}

interface UsageBarProps {
  percent: number;
  label: string;
}

function UsageBar({ percent, label }: UsageBarProps) {
  const color =
    percent >= 90 ? 'bg-red-500' :
    percent >= 70 ? 'bg-amber-500' :
    'bg-emerald-500';

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
        <span>{label}</span>
        <span className="font-semibold">{percent}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${percent}%` }}
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          role="progressbar"
        />
      </div>
    </div>
  );
}

interface ApiKeyCardProps {
  apiKey: ApiKeyWithUsage;
  onRevoke: (id: string) => void;
  onRenew: (id: string) => void;
  onCopy: (key: string) => void;
  onEdit: (apiKey: ApiKeyWithUsage) => void;
  onDelete: (id: string) => void;
}

function ApiKeyCard({ apiKey, onRevoke, onRenew, onCopy, onEdit, onDelete }: ApiKeyCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-brand-50 flex items-center justify-center">
            <Key className="h-5 w-5 text-brand-600" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">{apiKey.name}</h3>
            <p className="text-xs text-slate-500 font-mono">{apiKey.key_prefix}...</p>
          </div>
        </div>
        <StatusBadge active={apiKey.is_active} expired={apiKey.isExpired} />
      </div>

      <div className="space-y-3 mb-4">
        <UsageBar
          percent={apiKey.usagePercentDaily}
          label={`Quota journalier : ${apiKey.usage_today} / ${apiKey.quota_daily}`}
        />
        <UsageBar
          percent={apiKey.usagePercentMonthly}
          label={`Quota mensuel : ${apiKey.usage_this_month} / ${apiKey.quota_monthly}`}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs text-slate-500 mb-4">
        <div>
          <span className="font-semibold text-slate-700">Rate limit :</span>{' '}
          {apiKey.rate_limit} req/h
        </div>
        <div>
          <span className="font-semibold text-slate-700">Créée le :</span>{' '}
          {formatApiKeyDate(apiKey.created_at)}
        </div>
        {apiKey.expires_at && (
          <div>
            <span className="font-semibold text-slate-700">Expire le :</span>{' '}
            {formatDateOnly(apiKey.expires_at)}
          </div>
        )}
        {apiKey.last_used_at && (
          <div>
            <span className="font-semibold text-slate-700">Dernière utilisation :</span>{' '}
            {formatApiKeyDate(apiKey.last_used_at)}
          </div>
        )}
      </div>

      {apiKey.allowed_domains && apiKey.allowed_domains.length > 0 && (
        <div className="mb-4">
          <span className="text-xs font-semibold text-slate-700">Domaines autorisés :</span>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {apiKey.allowed_domains.map((domain) => (
              <span
                key={domain}
                className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-xs text-slate-600 border border-slate-200"
              >
                {domain}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => onCopy(apiKey.key_prefix)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Copier le préfixe
        </button>
        <button
          type="button"
          onClick={() => onEdit(apiKey)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Modifier
        </button>
        {!apiKey.isExpired && apiKey.is_active && (
          <button
            type="button"
            onClick={() => onRevoke(apiKey.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200 transition-colors"
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Révoquer
          </button>
        )}
        {apiKey.isExpired && (
          <button
            type="button"
            onClick={() => onRenew(apiKey.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-100 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-200 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Renouveler
          </button>
        )}
        <button
          type="button"
          onClick={() => onDelete(apiKey.id)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Supprimer
        </button>
      </div>
    </div>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function AdminApiKeysPage() {
  const router = useRouter();
  const [apiKeys, setApiKeys] = useState<ApiKeyWithUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<NewKeyResult | null>(null);
  const [showNewKeyForm, setShowNewKeyForm] = useState(false);

  // Formulaire de création
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyDomains, setNewKeyDomains] = useState('');
  const [newKeyRateLimit, setNewKeyRateLimit] = useState(1000);
  const [newKeyQuotaDaily, setNewKeyQuotaDaily] = useState(10000);
  const [newKeyQuotaMonthly, setNewKeyQuotaMonthly] = useState(100000);
  const [newKeyExpiresIn, setNewKeyExpiresIn] = useState('30'); // jours

  // Formulaire d'édition
  const [editingKey, setEditingKey] = useState<ApiKeyWithUsage | null>(null);
  const [editName, setEditName] = useState('');
  const [editDomains, setEditDomains] = useState('');
  const [editIps, setEditIps] = useState('');
  const [editRateLimit, setEditRateLimit] = useState(0);
  const [editQuotaDaily, setEditQuotaDaily] = useState(0);
  const [editQuotaMonthly, setEditQuotaMonthly] = useState(0);
  const [editExpiresAt, setEditExpiresAt] = useState('');
  const [saving, setSaving] = useState(false);

  const authClient = useMemo(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) return null;
    return createBrowserClient(supabaseUrl, supabaseAnonKey);
  }, []);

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
    if (!authClient) return;
    await endAdminSessionFromClient();
    await authClient.auth.signOut();
    router.replace('/admin/login');
  }, [authClient, router]);

  const loadApiKeys = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/admin/api-keys', { cache: 'no-store' });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Chargement impossible');
      }

      const keys: ApiKeyWithUsage[] = (payload.data ?? []).map((key: ApiKeyRow) => {
        const dailyPercent = calculateUsagePercent(key.usage_today ?? 0, key.quota_daily ?? 10000);
        const monthlyPercent = calculateUsagePercent(key.usage_this_month ?? 0, key.quota_monthly ?? 100000);
        const isExpired = key.expires_at ? new Date(key.expires_at) < new Date() : false;

        return {
          ...key,
          usagePercentDaily: dailyPercent,
          usagePercentMonthly: monthlyPercent,
          isActive: key.is_active ?? true,
          isExpired,
        };
      });

      setApiKeys(keys);
    } catch (err) {
      console.error('[AdminApiKeys] Erreur chargement:', err);
      setError(err instanceof Error ? err.message : 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await loadApiKeys();
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [loadApiKeys]);

  const handleCreateKey = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const domains = newKeyDomains
        .split(',')
        .map((d) => d.trim())
        .filter((d) => d.length > 0);

      const response = await fetch('/api/admin/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newKeyName || 'Clé sans nom',
          allowedDomains: domains.length > 0 ? domains : undefined,
          rateLimit: newKeyRateLimit,
          quotaDaily: newKeyQuotaDaily,
          quotaMonthly: newKeyQuotaMonthly,
          expiresAt: newKeyExpiresIn ? new Date(Date.now() + parseInt(newKeyExpiresIn) * 24 * 60 * 60 * 1000).toISOString() : null,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Création impossible');
      }

      if (!payload?.data?.stored?.id) {
        throw new Error('Réponse invalide du serveur lors de la création de la clé');
      }

      setNewKey(payload.data);
      setShowNewKeyForm(false);
      setNewKeyName('');
      setNewKeyDomains('');
      setNewKeyRateLimit(1000);
      setNewKeyQuotaDaily(10000);
      setNewKeyQuotaMonthly(100000);
      setNewKeyExpiresIn('30');

      await loadApiKeys();
    } catch (err) {
      console.error('[AdminApiKeys] Erreur création:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la création');
    }
  }, [newKeyName, newKeyDomains, newKeyRateLimit, newKeyQuotaDaily, newKeyQuotaMonthly, newKeyExpiresIn, loadApiKeys]);

  const handleRevokeKey = useCallback(async (id: string) => {
    if (!confirm('Révoquer cette clé API ? Elle ne pourra plus être utilisée.')) return;

    try {
      const response = await fetch(`/api/admin/api-keys/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revoke' }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Révocation impossible');
      }

      await loadApiKeys();
    } catch (err) {
      console.error('[AdminApiKeys] Erreur révocation:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la révocation');
    }
  }, [loadApiKeys]);

  const handleRenewKey = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/admin/api-keys/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'renew',
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          is_active: true,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Renouvellement impossible');
      }

      await loadApiKeys();
    } catch (err) {
      console.error('[AdminApiKeys] Erreur renouvellement:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du renouvellement');
    }
  }, [loadApiKeys]);

  const handleCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
  }, []);

  const handleOpenEditModal = useCallback((apiKey: ApiKeyWithUsage) => {
    setEditingKey(apiKey);
    setEditName(apiKey.name);
    setEditDomains((apiKey.allowed_domains ?? []).join(', '));
    setEditIps((apiKey.allowed_ips ?? []).join(', '));
    setEditRateLimit(apiKey.rate_limit);
    setEditQuotaDaily(apiKey.quota_daily);
    setEditQuotaMonthly(apiKey.quota_monthly);
    setEditExpiresAt(apiKey.expires_at ? apiKey.expires_at.slice(0, 10) : '');
  }, []);

  const handleUpdateKey = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKey) return;
    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/api-keys/${editingKey.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          allowedDomains: editDomains.split(',').map((d) => d.trim()).filter(Boolean),
          allowedIps: editIps.split(',').map((d) => d.trim()).filter(Boolean),
          rateLimit: editRateLimit,
          quotaDaily: editQuotaDaily,
          quotaMonthly: editQuotaMonthly,
          expiresAt: editExpiresAt ? new Date(editExpiresAt).toISOString() : null,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Mise à jour impossible');
      }

      setEditingKey(null);
      await loadApiKeys();
    } catch (err) {
      console.error('[AdminApiKeys] Erreur mise à jour:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour');
    } finally {
      setSaving(false);
    }
  }, [editingKey, editName, editDomains, editIps, editRateLimit, editQuotaDaily, editQuotaMonthly, editExpiresAt, loadApiKeys]);

  const handleDeleteKey = useCallback(async (id: string) => {
    if (!confirm('Supprimer définitivement cette clé API ? Cette action est irréversible.')) return;

    try {
      const response = await fetch(`/api/admin/api-keys/${id}`, { method: 'DELETE' });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Suppression impossible');
      }

      await loadApiKeys();
    } catch (err) {
      console.error('[AdminApiKeys] Erreur suppression:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la suppression');
    }
  }, [loadApiKeys]);

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <header className="px-4 py-4 border-b border-slate-100">
          <h1 className="font-semibold text-slate-900">Anti Pepins Admin</h1>
          <p className="mt-1 text-xs text-slate-500">Gestion des API Keys</p>
        </header>

        <nav aria-label="Navigation" className="flex-1 overflow-y-auto p-3 space-y-1">
          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            Retour au dashboard
          </Link>
        </nav>

        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-4 py-2 text-left text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 bg-white px-6 py-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Clés API SDK</h2>
            <p className="text-xs text-slate-500">Gérez les accès à l&apos;API d&apos;analyse</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadApiKeys}
              className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Actualiser
            </button>
            <button
              type="button"
              onClick={() => setShowNewKeyForm(!showNewKeyForm)}
              className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouvelle clé
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {newKey && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-6 w-6 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
                <div className="flex-1">
                  <h3 className="text-base font-bold text-emerald-900 mb-2">
                    Clé API créée avec succès
                  </h3>
                  <p className="text-sm text-emerald-800 mb-3">
                    Copiez cette clé immédiatement. Elle ne sera affichée qu&apos;une seule fois.
                  </p>
                  <div className="flex items-center gap-2 bg-white rounded-xl border border-emerald-200 p-3">
                    <code className="flex-1 text-sm font-mono text-slate-900 break-all">
                      {newKey.key}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(newKey.key)}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-200 transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copier
                    </button>
                  </div>
                  <p className="text-xs text-emerald-700 mt-2">
                    Préfixe : <span className="font-mono font-semibold">{newKey.stored.key_prefix}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNewKey(null)}
                className="mt-4 text-xs font-semibold text-emerald-700 hover:underline"
              >
                Fermer
              </button>
            </div>
          )}

          {showNewKeyForm && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-bold text-slate-900 mb-4">Créer une nouvelle clé API</h3>
              <form onSubmit={handleCreateKey} className="space-y-4">
                <div>
                  <label htmlFor="key-name" className="block text-sm font-semibold text-slate-700 mb-1">
                    Nom de la structure
                  </label>
                  <input
                    id="key-name"
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="Ex: Mon application React"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label htmlFor="key-domains" className="block text-sm font-semibold text-slate-700 mb-1">
                    Domaines autorisés (optionnel)
                  </label>
                  <input
                    id="key-domains"
                    type="text"
                    value={newKeyDomains}
                    onChange={(e) => setNewKeyDomains(e.target.value)}
                    placeholder="exemple.com, *.monapp.com"
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Séparez les domaines par des virgules. Laissez vide pour autoriser tous les domaines.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="key-rate" className="block text-sm font-semibold text-slate-700 mb-1">
                      Rate limit (req/h)
                    </label>
                    <input
                      id="key-rate"
                      type="number"
                      value={newKeyRateLimit}
                      onChange={(e) => setNewKeyRateLimit(parseInt(e.target.value) || 0)}
                      min={0}
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="key-daily" className="block text-sm font-semibold text-slate-700 mb-1">
                      Quota journalier
                    </label>
                    <input
                      id="key-daily"
                      type="number"
                      value={newKeyQuotaDaily}
                      onChange={(e) => setNewKeyQuotaDaily(parseInt(e.target.value) || 0)}
                      min={0}
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="key-monthly" className="block text-sm font-semibold text-slate-700 mb-1">
                      Quota mensuel
                    </label>
                    <input
                      id="key-monthly"
                      type="number"
                      value={newKeyQuotaMonthly}
                      onChange={(e) => setNewKeyQuotaMonthly(parseInt(e.target.value) || 0)}
                      min={0}
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="key-expires" className="block text-sm font-semibold text-slate-700 mb-1">
                    Durée de validité
                  </label>
                  <select
                    id="key-expires"
                    value={newKeyExpiresIn}
                    onChange={(e) => setNewKeyExpiresIn(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="7">7 jours</option>
                    <option value="30">30 jours</option>
                    <option value="90">90 jours</option>
                    <option value="365">1 an</option>
                    <option value="0">Jamais (illimité)</option>
                  </select>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                  >
                    Créer la clé
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewKeyForm(false)}
                    className="rounded-full bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
              Chargement des clés API...
            </div>
          ) : apiKeys.length === 0 ? (
            <EmptyState
              label="Aucune clé API. Créez-en une pour commencer."
              icon={Key}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {apiKeys.map((key) => (
                <ApiKeyCard
                  key={key.id}
                  apiKey={key}
                  onRevoke={handleRevokeKey}
                  onRenew={handleRenewKey}
                  onCopy={handleCopy}
                  onEdit={handleOpenEditModal}
                  onDelete={handleDeleteKey}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {editingKey && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div
              className="fixed inset-0 transition-opacity bg-slate-900 bg-opacity-75"
              onClick={() => !saving && setEditingKey(null)}
            />

            <div className="relative inline-block w-full max-w-2xl p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-900">
                  Modifier la clé « {editingKey.name} »
                </h3>
                {!saving && (
                  <button type="button" onClick={() => setEditingKey(null)} className="text-slate-400 hover:text-slate-600">
                    <XCircle className="h-6 w-6" aria-hidden="true" />
                  </button>
                )}
              </div>

              <form onSubmit={handleUpdateKey} className="space-y-4">
                <div>
                  <label htmlFor="edit-name" className="block text-sm font-semibold text-slate-700 mb-1">
                    Nom de la structure
                  </label>
                  <input
                    id="edit-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    disabled={saving}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label htmlFor="edit-domains" className="block text-sm font-semibold text-slate-700 mb-1">
                    Domaines autorisés
                  </label>
                  <input
                    id="edit-domains"
                    type="text"
                    value={editDomains}
                    onChange={(e) => setEditDomains(e.target.value)}
                    placeholder="exemple.com, *.monapp.com"
                    disabled={saving}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label htmlFor="edit-ips" className="block text-sm font-semibold text-slate-700 mb-1">
                    IPs autorisées
                  </label>
                  <input
                    id="edit-ips"
                    type="text"
                    value={editIps}
                    onChange={(e) => setEditIps(e.target.value)}
                    placeholder="192.168.1.1, 10.0.0.0/8"
                    disabled={saving}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="edit-rate" className="block text-sm font-semibold text-slate-700 mb-1">
                      Rate limit (req/h)
                    </label>
                    <input
                      id="edit-rate"
                      type="number"
                      value={editRateLimit}
                      onChange={(e) => setEditRateLimit(parseInt(e.target.value) || 0)}
                      min={0}
                      disabled={saving}
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-daily" className="block text-sm font-semibold text-slate-700 mb-1">
                      Quota journalier
                    </label>
                    <input
                      id="edit-daily"
                      type="number"
                      value={editQuotaDaily}
                      onChange={(e) => setEditQuotaDaily(parseInt(e.target.value) || 0)}
                      min={0}
                      disabled={saving}
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-monthly" className="block text-sm font-semibold text-slate-700 mb-1">
                      Quota mensuel
                    </label>
                    <input
                      id="edit-monthly"
                      type="number"
                      value={editQuotaMonthly}
                      onChange={(e) => setEditQuotaMonthly(parseInt(e.target.value) || 0)}
                      min={0}
                      disabled={saving}
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="edit-expires" className="block text-sm font-semibold text-slate-700 mb-1">
                    Expiration
                  </label>
                  <input
                    id="edit-expires"
                    type="date"
                    value={editExpiresAt}
                    onChange={(e) => setEditExpiresAt(e.target.value)}
                    disabled={saving}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Laissez vide pour supprimer l&apos;expiration.
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:bg-brand-300"
                  >
                    {saving ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingKey(null)}
                    disabled={saving}
                    className="rounded-full bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
