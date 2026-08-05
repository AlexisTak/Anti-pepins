'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  Key,
  Building2,
  Mail,
  Globe,
  FileText,
  BarChart3,
  AlertTriangle,
  ExternalLink,
  Copy,
  Plus,
} from 'lucide-react';
import { endAdminSessionFromClient } from '@/hooks/useAdminSessionHeartbeat';
import type { Database } from '@/types/supabase';

type ApiKeyRequest = Database['public']['Tables']['api_key_requests']['Row'];

interface ExtendedApiKeyRequest extends ApiKeyRequest {
  isPending: boolean;
  isApproved: boolean;
  isRejected: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('fr-FR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getVolumeLabel(volume: string): string {
  switch (volume) {
    case 'low': return '< 1 000 req/jour';
    case 'medium': return '1 000 - 10 000 req/jour';
    case 'high': return '> 10 000 req/jour';
    default: return volume;
  }
}

function getStatusBadge(request: ExtendedApiKeyRequest): React.ReactNode {
  if (request.isPending) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
        <Clock className="h-3 w-3" aria-hidden="true" />
        En attente
      </span>
    );
  }
  if (request.isApproved) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
        <CheckCircle className="h-3 w-3" aria-hidden="true" />
        Approuvée
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
      <XCircle className="h-3 w-3" aria-hidden="true" />
      Rejetée
    </span>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────

export default function ApiKeyRequestsPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<ExtendedApiKeyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  // États pour le modal d'approbation
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ApiKeyRequest | null>(null);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyQuotaDaily, setNewKeyQuotaDaily] = useState(1000);
  const [newKeyQuotaMonthly, setNewKeyQuotaMonthly] = useState(30000);
  const [newKeyRateLimit, setNewKeyRateLimit] = useState(1000);
  const [newKeyAllowedDomains, setNewKeyAllowedDomains] = useState('');
  const [newKeyAllowedIps, setNewKeyAllowedIps] = useState('');
  const [newKeyExpiresAt, setNewKeyExpiresAt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);

  // États pour le modal de rejet
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  // ─── Fetch requests ─────────────────────────────────────────────────────────

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/admin/api-key-requests');
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Erreur lors du chargement');
      }

      const data = result.data as ApiKeyRequest[];
      const extended: ExtendedApiKeyRequest[] = (data || []).map(req => ({
        ...req,
        isPending: req.status === 'pending',
        isApproved: req.status === 'approved',
        isRejected: req.status === 'rejected',
      }));

      setRequests(extended);
    } catch (err) {
      console.error('Erreur chargement demandes:', err);
      setError('Impossible de charger les demandes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await fetchRequests();
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchRequests]);

  // ─── Actions ────────────────────────────────────────────────────────────────

  const handleOpenApproveModal = useCallback((request: ApiKeyRequest) => {
    setSelectedRequest(request);
    setNewKeyName(`${request.organization_name} - ${request.contact_name}`);
    setNewKeyAllowedDomains(new URL(request.website).hostname);
    setNewKeyQuotaDaily(request.expected_volume === 'low' ? 1000 : request.expected_volume === 'medium' ? 10000 : 100000);
    setNewKeyQuotaMonthly(request.expected_volume === 'low' ? 30000 : request.expected_volume === 'medium' ? 300000 : 3000000);
    setNewKeyRateLimit(1000);
    setNewKeyExpiresAt('');
    setGeneratedKey(null);
    setShowApproveModal(true);
  }, []);

  const handleApprove = useCallback(async () => {
    if (!selectedRequest) return;
    setGenerating(true);

    try {
      // 1. Créer la clé API
      const response = await fetch('/api/admin/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newKeyName,
          allowedDomains: newKeyAllowedDomains.split(',').map(d => d.trim()).filter(Boolean),
          allowedIps: newKeyAllowedIps.split(',').map(d => d.trim()).filter(Boolean),
          quotaDaily: newKeyQuotaDaily,
          quotaMonthly: newKeyQuotaMonthly,
          rateLimit: newKeyRateLimit,
          expiresAt: newKeyExpiresAt || null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Erreur création clé');
      }

      const created = result.data as { key: string; stored: { id: string } } | undefined;
      if (!created?.stored?.id) {
        throw new Error('Réponse invalide du serveur lors de la création de la clé');
      }
      const { key: _fullKey, stored } = created;

      // 2. Mettre à jour la demande
      const updateResponse = await fetch(`/api/admin/api-key-requests/${selectedRequest.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'approved',
          apiKeyId: stored.id,
          reviewNotes: `Clé générée: ${stored.id.slice(0, 8)}...`,
        }),
      });

      const updateResult = await updateResponse.json();
      if (!updateResponse.ok || !updateResult.success) {
        throw new Error(updateResult.error || 'Échec de la mise à jour de la demande');
      }

      setGeneratedKey(_fullKey);
      setRequests(prev =>
        prev.map(req =>
          req.id === selectedRequest.id
            ? { ...req, status: 'approved', reviewed_at: new Date().toISOString(), api_key_id: stored.id }
            : req
        )
      );
    } catch (err) {
      console.error('Erreur approbation:', err);
      alert(`Erreur: ${err instanceof Error ? err.message : 'Échec de l\'approbation'}`);
    } finally {
      setGenerating(false);
    }
  }, [selectedRequest, newKeyName, newKeyAllowedDomains, newKeyAllowedIps, newKeyQuotaDaily, newKeyQuotaMonthly, newKeyRateLimit, newKeyExpiresAt]);

  const handleOpenRejectModal = useCallback((request: ApiKeyRequest) => {
    setSelectedRequest(request);
    setRejectReason('');
    setShowRejectModal(true);
  }, []);

  const handleReject = useCallback(async () => {
    if (!selectedRequest) return;
    setRejecting(true);

    try {
      const response = await fetch(`/api/admin/api-key-requests/${selectedRequest.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'rejected',
          reviewNotes: rejectReason || 'Demande rejetée',
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Échec du rejet');
      }

      setRequests(prev =>
        prev.map(req =>
          req.id === selectedRequest.id
            ? { ...req, status: 'rejected', reviewed_at: new Date().toISOString() }
            : req
        )
      );

      setShowRejectModal(false);
    } catch (err) {
      console.error('Erreur rejet:', err);
      alert(`Erreur: ${err instanceof Error ? err.message : 'Échec du rejet'}`);
    } finally {
      setRejecting(false);
    }
  }, [selectedRequest, rejectReason]);

  const handleCopyKey = useCallback(async () => {
    if (generatedKey) {
      await navigator.clipboard.writeText(generatedKey);
      alert('Clé copiée ! Stockez-la dans un gestionnaire de mots de passe.');
    }
  }, [generatedKey]);

  // ─── Filtres ────────────────────────────────────────────────────────────────

  const filteredRequests = requests.filter(req => {
    if (filter === 'pending') return req.isPending;
    if (filter === 'approved') return req.isApproved;
    if (filter === 'rejected') return req.isRejected;
    return true;
  });

  const pendingCount = requests.filter(r => r.isPending).length;

  // ─── Rendu ──────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                <span className="font-medium">Retour</span>
              </Link>
              <h1 className="text-xl font-bold text-gray-900">
                Demandes de clés API
              </h1>
              {pendingCount > 0 && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                  {pendingCount} en attente
                </span>
              )}
            </div>
            <button
              onClick={() => endAdminSessionFromClient().then(() => router.push('/admin/login'))}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
            >
              <Key className="h-4 w-4" aria-hidden="true" />
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      {/* Filtres */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center gap-2 mb-6">
          {(['all', 'pending', 'approved', 'rejected'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f
                  ? 'bg-brand-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {f === 'all' ? 'Toutes' : f === 'pending' ? 'En attente' : f === 'approved' ? 'Approuvées' : 'Rejetées'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-brand-600 border-t-transparent" />
            <p className="mt-4 text-gray-600">Chargement des demandes...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-800">
            <AlertTriangle className="h-5 w-5 inline mr-2" />
            {error}
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-500">
            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium">Aucune demande {filter !== 'all' ? filter : ''}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map(request => (
              <div
                key={request.id}
                className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-3">
                      <Building2 className="h-5 w-5 text-gray-400" aria-hidden="true" />
                      <h3 className="text-lg font-bold text-gray-900 truncate">
                        {request.organization_name}
                      </h3>
                      {getStatusBadge({
                        ...request,
                        isPending: request.status === 'pending',
                        isApproved: request.status === 'approved',
                        isRejected: request.status === 'rejected',
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                      <div className="flex items-start gap-2">
                        <Mail className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500">Contact</p>
                          <p className="text-sm font-medium text-gray-900">{request.contact_name}</p>
                          <a href={`mailto:${request.email}`} className="text-sm text-brand-700 hover:underline">{request.email}</a>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Globe className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500">Site web</p>
                          <a
                            href={request.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-brand-700 hover:underline inline-flex items-center gap-1"
                          >
                            {new URL(request.website).hostname}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <BarChart3 className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500">Volume estimé</p>
                          <p className="text-sm font-medium text-gray-900">{getVolumeLabel(request.expected_volume)}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Clock className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500">Soumise le</p>
                          <p className="text-sm font-medium text-gray-900">{formatDate(request.created_at)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Usage décrit</p>
                      <p className="text-sm text-gray-800 whitespace-pre-wrap">{request.use_case}</p>
                      {request.comments && (
                        <>
                          <p className="text-xs font-semibold text-gray-500 uppercase mt-3 mb-1">Commentaires</p>
                          <p className="text-sm text-gray-700">{request.comments}</p>
                        </>
                      )}
                    </div>

                    {request.status !== 'pending' && (
                      <div className="text-xs text-gray-500">
                        {request.reviewed_at && (
                          <span className="mr-4">
                            Révisée le {formatDate(request.reviewed_at)}
                          </span>
                        )}
                        {request.review_notes && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded">
                            <FileText className="h-3 w-3" />
                            {request.review_notes}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {request.status === 'pending' && (
                    <div className="flex flex-col gap-2 shrink-0">
                      <button
                        onClick={() => handleOpenApproveModal(request)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                      >
                        <CheckCircle className="h-4 w-4" />
                        Approuver
                      </button>
                      <button
                        onClick={() => handleOpenRejectModal(request)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 font-medium rounded-lg border border-red-200 transition-colors"
                      >
                        <XCircle className="h-4 w-4" />
                        Rejeter
                      </button>
                    </div>
                  )}

                  {request.status === 'approved' && request.api_key_id && (
                    <div className="shrink-0">
                      <Link
                        href={`/admin/api-keys`}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors"
                      >
                        <Key className="h-4 w-4" />
                        Voir la clé
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal d'approbation */}
      {showApproveModal && selectedRequest && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 transition-opacity bg-gray-900 bg-opacity-75" onClick={() => !generating && setShowApproveModal(false)} />

            <div className="relative inline-block w-full max-w-2xl p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">
                  Approuver et générer une clé API
                </h3>
                {!generating && (
                  <button
                    onClick={() => setShowApproveModal(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XCircle className="h-6 w-6" />
                  </button>
                )}
              </div>

              {generatedKey ? (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                    <CheckCircle className="h-6 w-6 text-emerald-600 mb-2" />
                    <p className="font-semibold text-emerald-900">Clé générée avec succès !</p>
                    <p className="text-sm text-emerald-700 mt-1">
                      Copiez cette clé immédiatement. Elle ne sera affichée qu&apos;une seule fois.
                    </p>
                  </div>

                  <div className="bg-gray-900 rounded-xl p-4 flex items-center justify-between gap-4">
                    <code className="text-sm text-emerald-400 font-mono break-all">
                      {generatedKey}
                    </code>
                    <button
                      onClick={handleCopyKey}
                      className="shrink-0 inline-flex items-center gap-2 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                    >
                      <Copy className="h-4 w-4" />
                      Copier
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      setShowApproveModal(false);
                      setGeneratedKey(null);
                      setSelectedRequest(null);
                    }}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                  >
                    Terminer
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-brand-50 border border-brand-200 rounded-xl p-4">
                    <p className="text-sm text-brand-800">
                      <strong>Demande de :</strong> {selectedRequest.organization_name} ({selectedRequest.contact_name})
                      <br />
                      <strong>Site :</strong> {selectedRequest.website}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom de la clé
                    </label>
                    <input
                      type="text"
                      value={newKeyName}
                      onChange={e => setNewKeyName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                      disabled={generating}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Quota journalier
                      </label>
                      <input
                        type="number"
                        value={newKeyQuotaDaily}
                        onChange={e => setNewKeyQuotaDaily(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                        disabled={generating}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Quota mensuel
                      </label>
                      <input
                        type="number"
                        value={newKeyQuotaMonthly}
                        onChange={e => setNewKeyQuotaMonthly(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                        disabled={generating}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Rate limit (req/heure)
                    </label>
                    <input
                      type="number"
                      value={newKeyRateLimit}
                      onChange={e => setNewKeyRateLimit(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                      disabled={generating}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Domaines autorisés (séparés par virgule)
                    </label>
                    <input
                      type="text"
                      value={newKeyAllowedDomains}
                      onChange={e => setNewKeyAllowedDomains(e.target.value)}
                      placeholder="example.com, *.example.com"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                      disabled={generating}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Pré-rempli avec le domaine du site web
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      IPs autorisées (optionnel, CIDR accepté)
                    </label>
                    <input
                      type="text"
                      value={newKeyAllowedIps}
                      onChange={e => setNewKeyAllowedIps(e.target.value)}
                      placeholder="192.168.1.1, 10.0.0.0/8"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                      disabled={generating}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Laissez vide pour autoriser toutes les IPs
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Expiration (optionnel)
                    </label>
                    <input
                      type="datetime-local"
                      value={newKeyExpiresAt}
                      onChange={e => setNewKeyExpiresAt(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                      disabled={generating}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Laissez vide pour pas d&apos;expiration
                    </p>
                  </div>

                  <button
                    onClick={handleApprove}
                    disabled={generating || !newKeyName.trim()}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    {generating ? (
                      <>
                        <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                        Génération en cours...
                      </>
                    ) : (
                      <>
                        <Plus className="h-5 w-5" />
                        Générer la clé API
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de rejet */}
      {showRejectModal && selectedRequest && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 transition-opacity bg-gray-900 bg-opacity-75" onClick={() => !rejecting && setShowRejectModal(false)} />

            <div className="relative inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">
                  Rejeter la demande
                </h3>
                {!rejecting && (
                  <button
                    onClick={() => setShowRejectModal(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XCircle className="h-6 w-6" />
                  </button>
                )}
              </div>

              <div className="space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-sm text-red-800">
                    <strong>Demande de :</strong> {selectedRequest.organization_name}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Motif du rejet (optionnel)
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    rows={4}
                    placeholder="Ex: Usage non conforme, informations manquantes..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
                    disabled={rejecting}
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowRejectModal(false)}
                    disabled={rejecting}
                    className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors disabled:opacity-50"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={rejecting}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {rejecting ? (
                      <>
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                        Rejet en cours...
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        Rejeter
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
