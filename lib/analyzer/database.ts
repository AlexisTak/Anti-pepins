/**
 * @file database.ts
 * Base de données en mémoire pour la gestion des listes et de l'historique.
 */

import type { ListEntry, AnalysisHistory, AnalyzableType, ScamType, RiskLevel } from "./types";
import { createServerSupabaseClient } from '@/lib/supabase/server';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ReportedScam {
  readonly id: string;
  readonly value: string; // masqué
  readonly type: AnalyzableType;
  readonly score: number;
  readonly scamTypes: readonly ScamType[];
  readonly reportedAt: string; // ISO 8601
  readonly details: string;
}

// ─── Structure interne ────────────────────────────────────────────────────────

interface Db {
  blacklist:     Map<string, ListEntry>;
  whitelist:     Map<string, ListEntry>;
  history:       Map<string, AnalysisHistory>;
  reportedScams: Map<string, ReportedScam>;
}

const db: Db = {
  blacklist:     new Map(),
  whitelist:     new Map(),
  history:       new Map(),
  reportedScams: new Map(),
};

// ─── Données par défaut ───────────────────────────────────────────────────────

const DEFAULT_BLACKLIST: readonly Omit<ListEntry, "addedAt">[] = [
  { value: "amaz0n.com", type: "url", reason: "Domain spoofing – imitation d'Amazon",  addedBy: "system" },
  { value: "paypaI.com", type: "url", reason: "Domain spoofing – imitation de PayPal",  addedBy: "system" },
  { value: "g00gle.com", type: "url", reason: "Domain spoofing – imitation de Google",  addedBy: "system" },
] as const;

const DEFAULT_WHITELIST: readonly Omit<ListEntry, "addedAt">[] = [
  // Domaines officiels Biscuits IA / Anti-Pépins
  { value: "biscuits-ia.com",         type: "url", reason: "Domaine officiel Biscuits IA 🍪",        addedBy: "system" },
  { value: "anti-pepins.biscuits-ia.com", type: "url", reason: "Domaine officiel Anti-Pépins 🛡️",   addedBy: "system" },
  // Autres domaines de confiance
  { value: "google.com",         type: "url", reason: "Domaine de confiance",                        addedBy: "system" },
  { value: "amazon.com",         type: "url", reason: "Domaine de confiance",                        addedBy: "system" },
  { value: "paypal.com",         type: "url", reason: "Domaine de confiance",                        addedBy: "system" },
  { value: "impots.gouv.fr",     type: "url", reason: "Site gouvernemental français",                addedBy: "system" },
  { value: "ameli.fr",           type: "url", reason: "Site officiel de l'Assurance Maladie",        addedBy: "system" },
  { value: "laposte.fr",         type: "url", reason: "Site officiel de La Poste",                   addedBy: "system" },
  { value: "service-public.fr",  type: "url", reason: "Portail officiel de l'administration française", addedBy: "system" },
] as const;

function initDb(): void {
  const now = new Date().toISOString();
  for (const entry of DEFAULT_BLACKLIST) {
    const key = normalizeKey(entry.value);
    if (!db.blacklist.has(key)) db.blacklist.set(key, { ...entry, value: key, addedAt: now });
  }
  for (const entry of DEFAULT_WHITELIST) {
    const key = normalizeKey(entry.value);
    if (!db.whitelist.has(key)) db.whitelist.set(key, { ...entry, value: key, addedAt: now });
  }
}

initDb();

// ─── Normalisation ────────────────────────────────────────────────────────────

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/$/, "");
}

/**
 * Clés à confronter aux listes pour une valeur donnée.
 *
 * Une URL blacklistée est stockée sous sa forme nue ("amaz0n.com"), mais
 * l'utilisateur soumet presque toujours une URL complète avec un chemin
 * ("https://amaz0n.com/gagnant"). `normalizeKey` seul produit alors
 * "amaz0n.com/gagnant", qui ne correspond ni par égalité ni par suffixe :
 * l'entrée de blacklist était donc silencieusement ignorée dès qu'une URL
 * portait un chemin, une query ou un port.
 *
 * On génère donc aussi la clé « hôte seul » quand la valeur ressemble à une URL.
 */
function candidateKeys(value: string): string[] {
  const key = normalizeKey(value);
  const keys = [key];

  // Isole l'hôte : coupe au premier /, ? ou #, puis retire un éventuel port.
  const host = key.split(/[/?#]/)[0]?.replace(/:\d+$/, "") ?? "";
  if (host.length > 0 && host !== key) keys.push(host);

  return keys;
}

/**
 * Vérifie si `value` correspond exactement à `entry`, ou en est un sous-domaine
 * (ex : "mail.google.com" correspond à l'entrée "google.com").
 *
 * Volontairement strict : une simple sous-chaîne ne suffit pas. Avec un test
 * `includes()` naïf, un texte qui mentionne juste "paypal.com" en passant
 * (par ex. un message d'Escroquerie qui cite la marque usurpée, ou une URL
 * du type "paypal.com.faux-domaine.ru") matchait la whitelist/blacklist et
 * court-circuitait TOUTE l'analyse (regex + IA), renvoyant instantanément un
 * résultat "safe" ou "critical" sans jamais appeler l'IA.
 */
function isDomainSuffixMatch(value: string, entry: string): boolean {
  return value === entry || value.endsWith(`.${entry}`);
}

function matchesList(value: string, list: Map<string, ListEntry>): boolean {
  const keys = candidateKeys(value);

  for (const key of keys) {
    if (list.has(key)) return true;
  }
  for (const entry of list.keys()) {
    if (keys.some((key) => isDomainSuffixMatch(key, entry))) return true;
  }
  return false;
}

// ─── Blacklist ────────────────────────────────────────────────────────────────

export function isInBlacklist(value: string): boolean {
  return matchesList(value, db.blacklist);
}

export async function addToBlacklist(
  value: string,
  type: AnalyzableType,
  reason: string,
  addedBy = "user",
): Promise<ListEntry> {
  const entry: ListEntry = {
    value:   normalizeKey(value),
    type,
    reason,
    addedAt: new Date().toISOString(),
    addedBy,
  };
  db.blacklist.set(entry.value, entry);
  await _persistBlacklistEntry(entry);
  return entry;
}

export async function removeFromBlacklist(value: string): Promise<boolean> {
  const key = normalizeKey(value);
  const existed = db.blacklist.delete(key);
  await _deleteBlacklistEntry(key);
  return existed;
}

export function getBlacklist(): ListEntry[] {
  return Array.from(db.blacklist.values());
}

// ─── Whitelist ────────────────────────────────────────────────────────────────

export function isInWhitelist(value: string): boolean {
  return matchesList(value, db.whitelist);
}

export async function addToWhitelist(
  value: string,
  type: AnalyzableType,
  reason: string,
  addedBy = "user",
): Promise<ListEntry> {
  const entry: ListEntry = {
    value:   normalizeKey(value),
    type,
    reason,
    addedAt: new Date().toISOString(),
    addedBy,
  };
  db.whitelist.set(entry.value, entry);
  await _persistWhitelistEntry(entry);
  return entry;
}

export async function removeFromWhitelist(value: string): Promise<boolean> {
  const key = normalizeKey(value);
  const existed = db.whitelist.delete(key);
  await _deleteWhitelistEntry(key);
  return existed;
}

export function getWhitelist(): ListEntry[] {
  return Array.from(db.whitelist.values());
}

// ─── Historique ───────────────────────────────────────────────────────────────

export async function addToHistory(
  id: string,
  inputType: AnalyzableType,
  inputValue: string,
  score: number,
  risk: RiskLevel,
  scamTypes: readonly ScamType[],
): Promise<AnalysisHistory> {
  const entry: AnalysisHistory = {
    id,
    inputType,
    inputValue: maskValue(inputValue, inputType),
    score,
    risk,
    scamTypes,
    timestamp: new Date().toISOString(),
    reported: false,
  };
  db.history.set(id, entry);

  try {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase.from('analysis_history').insert({
      id,
      input_type:  inputType,
      input_value: maskValue(inputValue, inputType),
      score,
      risk,
      scam_types:  [...scamTypes],
      reported:    false,
      is_scam:     score >= 60,
    });
    if (error) console.error('[database] Erreur persistance history:', error);
  } catch (err) {
    console.error('[database] Erreur persistance history:', err);
  }

  return entry;
}

// ─── Alertes d'usurpation SIRET/SIREN ──────────────────────────────────────────

export interface SiretMisuseAlertInput {
  readonly analysisId: string;
  readonly siren: string;
  readonly siret?: string;
  readonly companyName: string;
  readonly companyAddress?: string;
  readonly legalForm?: string;
  readonly creationDate?: string;
  readonly claimedName: string;
  readonly similarity: number;
}

export interface SiretMisuseAlert extends SiretMisuseAlertInput {
  readonly id: string;
  readonly contacted: boolean;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly foundPhone: string | null;
  readonly foundEmail: string | null;
  readonly contactSearchNote: string | null;
  readonly contactSources: readonly string[] | null;
  readonly contactSearchedAt: string | null;
}

/**
 * Une entreprise réelle et active du registre SIRENE vient d'être citée sous
 * un faux nom — son numéro circule dans une arnaque à son insu. On garde ses
 * coordonnées publiques (registre SIRENE, pas de donnée personnelle) pour
 * pouvoir la contacter et la prévenir.
 */
export async function recordSiretMisuseAlert(input: SiretMisuseAlertInput): Promise<void> {
  try {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase.from('siret_misuse_alerts').insert({
      analysis_id:     input.analysisId,
      siren:           input.siren,
      siret:           input.siret ?? null,
      company_name:    input.companyName,
      company_address: input.companyAddress ?? null,
      legal_form:      input.legalForm ?? null,
      creation_date:   input.creationDate ?? null,
      claimed_name:    input.claimedName,
      similarity:      input.similarity,
    });
    if (error) console.error('[database] Erreur persistance alerte usurpation SIRET:', error);
  } catch (err) {
    console.error('[database] Erreur persistance alerte usurpation SIRET:', err);
  }
}

export async function getSiretMisuseAlerts(limit = 50): Promise<SiretMisuseAlert[]> {
  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('siret_misuse_alerts')
      .select('id,analysis_id,siren,siret,company_name,company_address,legal_form,creation_date,claimed_name,similarity,contacted,notes,created_at,found_phone,found_email,contact_search_note,contact_sources,contact_searched_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[database] Erreur lecture alertes usurpation SIRET:', error);
      return [];
    }

    return (data ?? []).map((row) => ({
      id:                row.id,
      analysisId:        row.analysis_id,
      siren:             row.siren,
      siret:             row.siret ?? undefined,
      companyName:       row.company_name,
      companyAddress:    row.company_address ?? undefined,
      legalForm:         row.legal_form ?? undefined,
      creationDate:      row.creation_date ?? undefined,
      claimedName:       row.claimed_name,
      similarity:        row.similarity,
      contacted:         row.contacted,
      notes:             row.notes,
      createdAt:         row.created_at,
      foundPhone:        row.found_phone,
      foundEmail:        row.found_email,
      contactSearchNote: row.contact_search_note,
      contactSources:    row.contact_sources,
      contactSearchedAt: row.contact_searched_at,
    }));
  } catch (err) {
    console.error('[database] Erreur lecture alertes usurpation SIRET:', err);
    return [];
  }
}

export interface ContactSearchUpdate {
  readonly phone: string | null;
  readonly email: string | null;
  readonly note: string;
  readonly sources: readonly string[];
}

export async function saveSiretAlertContactSearch(
  id: string,
  result: ContactSearchUpdate,
): Promise<boolean> {
  try {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('siret_misuse_alerts')
      .update({
        found_phone:         result.phone,
        found_email:         result.email,
        contact_search_note: result.note,
        contact_sources:     [...result.sources],
        contact_searched_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      console.error('[database] Erreur sauvegarde recherche contact SIRET:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[database] Erreur sauvegarde recherche contact SIRET:', err);
    return false;
  }
}

export async function updateSiretAlertStatus(
  id: string,
  fields: { readonly contacted?: boolean; readonly notes?: string },
): Promise<boolean> {
  try {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('siret_misuse_alerts')
      .update({ contacted: fields.contacted, notes: fields.notes })
      .eq('id', id);
    if (error) {
      console.error('[database] Erreur mise à jour alerte SIRET:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[database] Erreur mise à jour alerte SIRET:', err);
    return false;
  }
}

export async function getHistory(limit = 50): Promise<AnalysisHistory[]> {
  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('analysis_history')
      .select('id,input_type,input_value,score,risk,scam_types,reported,created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[database] Erreur lecture history:', error);
      // Fallback en mémoire
      return Array.from(db.history.values())
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
        .slice(0, limit);
    }

    return (data ?? []).map((row) => ({
      id:         row.id,
      inputType:  row.input_type as AnalyzableType,
      inputValue: row.input_value,
      score:      row.score,
      risk:       row.risk as RiskLevel,
      scamTypes:  (row.scam_types ?? []) as ScamType[],
      timestamp:  row.created_at,
      reported:   row.reported,
    }));
  } catch (err) {
    console.error('[database] Erreur lecture history:', err);
    return Array.from(db.history.values())
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, limit);
  }
}

export function getHistoryEntry(id: string): AnalysisHistory | undefined {
  return db.history.get(id);
}

export async function getHistoryById(id: string): Promise<AnalysisHistory | undefined> {
  const cached = db.history.get(id);
  if (cached) return cached;

  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('analysis_history')
      .select('id,input_type,input_value,score,risk,scam_types,reported,created_at')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[database] Erreur lecture history par id:', error);
      return undefined;
    }
    if (!data) return undefined;

    return {
      id:         data.id,
      inputType:  data.input_type as AnalyzableType,
      inputValue: data.input_value,
      score:      data.score,
      risk:       data.risk as RiskLevel,
      scamTypes:  (data.scam_types ?? []) as ScamType[],
      timestamp:  data.created_at,
      reported:   data.reported,
    };
  } catch (err) {
    console.error('[database] Erreur lecture history par id:', err);
    return undefined;
  }
}

export async function markAsReported(id: string): Promise<boolean> {
  const entry = db.history.get(id);
  if (entry) entry.reported = true;

  try {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('analysis_history')
      .update({ reported: true })
      .eq('id', id);
    if (error) console.error('[database] Erreur markAsReported:', error);
  } catch (err) {
    console.error('[database] Erreur markAsReported:', err);
  }

  return !!entry;
}

export function clearHistory(): void {
  db.history.clear();
}

// ─── Signalements ─────────────────────────────────────────────────────────────

export async function addReportedScam(
  value: string,
  type: AnalyzableType,
  score: number,
  scamTypes: readonly ScamType[],
  details: string,
): Promise<ReportedScam> {
  const id = `scam_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;
  const scam: ReportedScam = {
    id,
    value: maskValue(value, type),
    type,
    score,
    scamTypes,
    reportedAt: new Date().toISOString(),
    details,
  };
  db.reportedScams.set(id, scam);

  try {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase.from('reported_scams').insert({
      id,
      value:       scam.value,
      type,
      score,
      scam_types:  [...scamTypes],
      details,
      reported_at: scam.reportedAt,
    });
    if (error) console.error('[database] Erreur insert reported_scams:', error);
  } catch (err) {
    console.error('[database] Erreur insert reported_scams:', err);
  }

  return scam;
}

export async function getReportedScams(limit = 50): Promise<ReportedScam[]> {
  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('reported_scams')
      .select('id,value,type,score,scam_types,details,reported_at')
      .order('reported_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[database] Erreur lecture reported_scams:', error);
      return getReportedScamsFromMemory(limit);
    }

    return (data ?? []).map((row) => ({
      id:         row.id,
      value:      row.value,
      type:       row.type as AnalyzableType,
      score:      row.score,
      scamTypes:  (row.scam_types ?? []) as ScamType[],
      reportedAt: row.reported_at,
      details:    row.details,
    }));
  } catch (err) {
    console.error('[database] Erreur lecture reported_scams:', err);
    return getReportedScamsFromMemory(limit);
  }
}

function getReportedScamsFromMemory(limit: number): ReportedScam[] {
  return Array.from(db.reportedScams.values())
    .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt))
    .slice(0, limit);
}

// ─── Statistiques ─────────────────────────────────────────────────────────────

interface DbStats {
  readonly blacklistCount: number;
  readonly whitelistCount: number;
  readonly historyCount: number;
  readonly reportedScamsCount: number;
  readonly recentAnalyses: number;
  readonly scamRate: number;
}

export async function getDatabaseStats(): Promise<DbStats> {
  const oneDayAgoIso = new Date(Date.now() - 86_400_000).toISOString();

  try {
    const supabase = createServerSupabaseClient();
    const [historyRes, reportedRes, recentRes, scamRes] = await Promise.all([
      supabase.from('analysis_history').select('id', { count: 'exact', head: true }),
      supabase.from('reported_scams').select('id', { count: 'exact', head: true }),
      supabase
        .from('analysis_history')
        .select('id', { count: 'exact', head: true })
        .gt('created_at', oneDayAgoIso),
      supabase
        .from('analysis_history')
        .select('id', { count: 'exact', head: true })
        .gte('score', 50),
    ]);

    const firstError =
      historyRes.error ?? reportedRes.error ?? recentRes.error ?? scamRes.error;
    if (firstError) {
      console.error('[database] Erreur stats Supabase:', firstError);
      return getDatabaseStatsFromMemory();
    }

    const historyCount = historyRes.count ?? 0;
    const scamCount    = scamRes.count ?? 0;

    return {
      blacklistCount:     db.blacklist.size,
      whitelistCount:     db.whitelist.size,
      historyCount,
      reportedScamsCount: reportedRes.count ?? 0,
      recentAnalyses:     recentRes.count ?? 0,
      scamRate: historyCount > 0 ? Math.round((scamCount / historyCount) * 100) : 0,
    };
  } catch (err) {
    console.error('[database] Erreur stats Supabase:', err);
    return getDatabaseStatsFromMemory();
  }
}

function getDatabaseStatsFromMemory(): DbStats {
  const history = Array.from(db.history.values());
  const oneDayAgo = Date.now() - 86_400_000;

  const recentAnalyses = history.filter(
    (h) => new Date(h.timestamp).getTime() > oneDayAgo,
  ).length;

  const scamCount = history.filter((h) => h.score >= 50).length;
  const scamRate  = history.length > 0
    ? Math.round((scamCount / history.length) * 100)
    : 0;

  return {
    blacklistCount:     db.blacklist.size,
    whitelistCount:     db.whitelist.size,
    historyCount:       db.history.size,
    reportedScamsCount: db.reportedScams.size,
    recentAnalyses,
    scamRate,
  };
}

// ─── Import / Export ──────────────────────────────────────────────────────────

export async function exportDatabase(): Promise<string> {
  return JSON.stringify({
    blacklist:     getBlacklist(),
    whitelist:     getWhitelist(),
    history:       await getHistory(1_000),
    reportedScams: await getReportedScams(1_000),
    exportedAt:    new Date().toISOString(),
  }, null, 2);
}

export function importDatabase(json: string): void {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(json) as Record<string, unknown>;
  } catch {
    console.error("[database] JSON invalide lors de l'import");
    return;
  }

  const importList = <T extends { value: string }>(
    raw: unknown,
    map: Map<string, T>,
  ): void => {
    if (!Array.isArray(raw)) return;
    for (const entry of raw as T[]) {
      if (typeof entry?.value === "string") map.set(entry.value, entry);
    }
  };

  const importById = <T extends { id: string }>(
    raw: unknown,
    map: Map<string, T>,
  ): void => {
    if (!Array.isArray(raw)) return;
    for (const entry of raw as T[]) {
      if (typeof entry?.id === "string") map.set(entry.id, entry);
    }
  };

  importList(data.blacklist, db.blacklist);
  importList(data.whitelist, db.whitelist);
  importById(data.history,       db.history       as Map<string, AnalysisHistory & { id: string }>);
  importById(data.reportedScams, db.reportedScams  as Map<string, ReportedScam   & { id: string }>);
}

export function resetDatabase(): void {
  db.blacklist.clear();
  db.whitelist.clear();
  db.history.clear();
  db.reportedScams.clear();
  initDb();
}

// ─── Synchronisation Supabase ─────────────────────────────────────────────────

let _loadingPromise: Promise<void> | null = null;
let _loadedAt = 0;
// Les autres instances serverless ne voient une confirmation admin qu'au rechargement.
const LISTS_TTL_MS = 5 * 60_000;

/** Renvoie false si une des deux lectures a échoué, pour réessayer au prochain appel. */
async function _doLoadLists(): Promise<boolean> {
  try {
    const supabase = createServerSupabaseClient();
    const [bl, wl] = await Promise.all([
      supabase.from('analyzer_blacklist').select('value,type,reason,added_by,added_at'),
      supabase.from('analyzer_whitelist').select('value,type,reason,added_by,added_at'),
    ]);
    if (bl.error) {
      console.error(`[database] Erreur lecture blacklist:`, formatSupabaseError(bl.error));
    }
    if (wl.error) {
      console.error(`[database] Erreur lecture whitelist:`, formatSupabaseError(wl.error));
    }
    if (bl.data) {
      for (const row of bl.data) {
        db.blacklist.set(row.value, {
          value:   row.value,
          type:    row.type as AnalyzableType,
          reason:  row.reason,
          addedBy: row.added_by,
          addedAt: row.added_at,
        });
      }
    }
    if (wl.data) {
      for (const row of wl.data) {
        db.whitelist.set(row.value, {
          value:   row.value,
          type:    row.type as AnalyzableType,
          reason:  row.reason,
          addedBy: row.added_by,
          addedAt: row.added_at,
        });
      }
    }
    return !bl.error && !wl.error;
  } catch (err) {
    console.error(`[database] Erreur chargement listes depuis Supabase:`, err);
    // Continuer avec les données par défaut en mémoire
    return false;
  }
}

/** Formate une erreur Supabase pour le logging */
function formatSupabaseError(error: { message?: string; details?: string; hint?: string; code?: string }): string {
  const parts: string[] = [];
  if (error.message) parts.push(`message: ${error.message}`);
  if (error.details) parts.push(`details: ${error.details}`);
  if (error.hint) parts.push(`hint: ${error.hint}`);
  if (error.code) parts.push(`code: ${error.code}`);
  return parts.length > 0 ? parts.join(' | ') : 'Erreur Supabase inconnue';
}

/**
 * Charge blacklist et whitelist depuis Supabase dans les Maps en mémoire.
 * No-op si le dernier chargement réussi date de moins de LISTS_TTL_MS ; un
 * échec n'est pas mémorisé. Les appels concurrents partagent la même Promise.
 * shortcut: le rechargement ajoute sans retirer — une entrée supprimée sur une
 * autre instance reste ici jusqu'au cold start ; resynchroniser si ça gêne.
 */
export async function loadListsFromSupabase(): Promise<void> {
  if (_loadingPromise) return _loadingPromise;
  if (_loadedAt && Date.now() - _loadedAt < LISTS_TTL_MS) return;
  _loadingPromise = _doLoadLists()
    .then((ok) => { if (ok) _loadedAt = Date.now(); })
    .finally(() => { _loadingPromise = null; });
  return _loadingPromise;
}

/** Resets l'état de chargement (pour les tests). */
export function resetLoadFlag(): void {
  _loadingPromise = null;
  _loadedAt = 0;
}

async function _persistBlacklistEntry(entry: ListEntry): Promise<void> {
  try {
    const supabase = createServerSupabaseClient();
    await supabase.from('analyzer_blacklist').upsert({
      value:    entry.value,
      type:     entry.type,
      reason:   entry.reason,
      added_by: entry.addedBy,
      added_at: entry.addedAt,
    }, { onConflict: 'value' });
  } catch (err) {
    console.error('[database] Erreur persistance blacklist:', err);
  }
}

async function _persistWhitelistEntry(entry: ListEntry): Promise<void> {
  try {
    const supabase = createServerSupabaseClient();
    await supabase.from('analyzer_whitelist').upsert({
      value:    entry.value,
      type:     entry.type,
      reason:   entry.reason,
      added_by: entry.addedBy,
      added_at: entry.addedAt,
    }, { onConflict: 'value' });
  } catch (err) {
    console.error('[database] Erreur persistance whitelist:', err);
  }
}

async function _deleteBlacklistEntry(value: string): Promise<void> {
  try {
    const supabase = createServerSupabaseClient();
    await supabase.from('analyzer_blacklist').delete().eq('value', value);
  } catch (err) {
    console.error('[database] Erreur suppression blacklist:', err);
  }
}

async function _deleteWhitelistEntry(value: string): Promise<void> {
  try {
    const supabase = createServerSupabaseClient();
    await supabase.from('analyzer_whitelist').delete().eq('value', value);
  } catch (err) {
    console.error('[database] Erreur suppression whitelist:', err);
  }
}

// ─── Masquage des données ─────────────────────────────────────────────────────

function maskValue(value: string, type: AnalyzableType): string {
  if (type === "phone") {
    const digits = value.replaceAll(/\D/g, "");
    return digits.length > 4 ? "*".repeat(digits.length - 4) + digits.slice(-4) : value;
  }
  if (type === "email") {
    const [local, domain] = value.split("@");
    if (local && domain && local.length > 3) {
      return `${local[0]}***${local.slice(-1)}@${domain}`;
    }
  }
  if (type === "siret") {
    // Masquer les 5 derniers chiffres du SIRET/SIREN
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length >= 9) {
      return "*".repeat(cleaned.length - 4) + cleaned.slice(-4);
    }
  }
  return value;
}