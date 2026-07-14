/**
 * @file feedback.ts
 * Boucle de rétroaction : les signalements alimentent la détection.
 *
 * Sans cette boucle, la plateforme oublie tout : un utilisateur signale une
 * arnaque, un modérateur la confirme… et l'utilisateur suivant, confronté à la
 * même URL, ne reçoit aucun avertissement. Le système ne s'améliore pas avec
 * l'usage, alors que c'est exactement ce qu'un service anti-arnaque promet.
 *
 * Deux chemins alimentent la liste noire :
 *
 *  1. **Confirmation par un modérateur** — chemin de confiance. Les entités du
 *     signalement passent directement en liste noire.
 *
 *  2. **Corroboration** — chemin automatique. Une même entité signalée par
 *     plusieurs personnes indépendantes devient suspecte sans intervention
 *     humaine. Un seul signalement ne suffit jamais : ce serait offrir à
 *     n'importe qui le pouvoir de faire blacklister le domaine d'un concurrent.
 */

import { createServerSupabaseClient } from "@/lib/supabase/server";

import type { AnalyzableType } from "./types";
import { extractEntities } from "./extract";
import { addToBlacklist, isInWhitelist } from "./database";

/**
 * Nombre de signalements indépendants à partir duquel une entité bascule
 * automatiquement en liste noire, sans modération.
 *
 * Trois est un compromis : assez pour qu'une personne isolée ne puisse pas
 * nuire à un tiers, assez peu pour qu'une campagne d'arnaque active soit
 * bloquée en quelques heures plutôt qu'en quelques jours.
 */
const AUTO_BLACKLIST_THRESHOLD = 3;

export interface PromotedEntity {
  readonly value: string;
  readonly type: AnalyzableType;
}

/**
 * Entités d'un signalement, prêtes à être mises en liste noire.
 *
 * Le formulaire de signalement ne recueille qu'une description en texte libre :
 * l'URL, l'email ou le numéro de l'escroc y sont noyés dans le récit de la
 * victime. Il faut donc les en extraire — c'est la seule information réellement
 * réutilisable du signalement.
 */
export function extractReportableEntities(
  description: string,
  options: { readonly exclude?: readonly string[] } = {},
): PromotedEntity[] {
  const { urls, emails, phones } = extractEntities(description, 10);

  const entities: PromotedEntity[] = [
    ...urls.map((value) => ({ value, type: "url" as const })),
    ...emails.map((value) => ({ value, type: "email" as const })),
    ...phones.map((value) => ({ value, type: "phone" as const })),
  ];

  const excluded = new Set(
    (options.exclude ?? []).map((v) => v.toLowerCase().trim()),
  );

  return entities.filter((e) => {
    // La victime figure dans son propre récit. Le signalement type est
    // « j'ai reçu un mail sur mon adresse marie@gmail.com de la part de
    // escroc@yopmail.com » : sans exclusion explicite, l'adresse de la VICTIME
    // est extraite au même titre que celle de l'escroc, et finit en liste noire.
    if (excluded.has(e.value.toLowerCase().trim())) return false;

    // Les victimes citent constamment la marque usurpée (« un faux mail de La
    // Poste »). Sans ce garde-fou, le premier signalement d'un phishing La Poste
    // blacklisterait laposte.fr — et casserait le service pour tout le monde.
    return !isInWhitelist(e.value);
  });
}

/**
 * Met en liste noire les entités d'un signalement confirmé par un modérateur.
 *
 * @returns Les entités effectivement promues.
 */
export async function promoteReportToBlacklist(
  reportId: number,
  description: string,
  scamType: string,
  moderator = "admin",
): Promise<PromotedEntity[]> {
  const entities = extractReportableEntities(description);

  await Promise.all(
    entities.map((entity) =>
      addToBlacklist(
        entity.value,
        entity.type,
        `Signalement #${reportId} confirmé (${scamType})`,
        moderator,
      ),
    ),
  );

  return entities;
}

/**
 * Enregistre les entités d'un nouveau signalement et met automatiquement en
 * liste noire celles qui atteignent le seuil de corroboration.
 *
 * Appelé à la RÉCEPTION du signalement, avant toute modération : c'est là que
 * réside l'intérêt du mécanisme. Une campagne d'arnaque active génère des
 * dizaines de signalements en quelques heures, bien avant qu'un modérateur ne
 * se connecte.
 *
 * @returns Les entités passées automatiquement en liste noire.
 */
export async function recordReportEntities(
  reportId: number,
  description: string,
  reporterEmail?: string | null,
): Promise<PromotedEntity[]> {
  const entities = extractReportableEntities(description, {
    exclude: reporterEmail ? [reporterEmail] : [],
  });
  if (entities.length === 0) return [];

  const promoted: PromotedEntity[] = [];

  for (const entity of entities) {
    // ─── Garde-fou du chemin AUTOMATIQUE ───────────────────────────────────
    //
    // Seules les URLs peuvent être mises en liste noire sans intervention
    // humaine. Un email ou un numéro trouvé dans un récit est FONDAMENTALEMENT
    // ambigu : rien, dans « ils m'ont appelée sur mon 06 12 34 56 78 », ne
    // distingue le numéro de la victime de celui de l'escroc. Blacklister le
    // numéro d'une victime, c'est lui infliger un second préjudice — et le faire
    // sans qu'aucun humain n'ait relu le signalement.
    //
    // Une URL est sans ambiguïté : personne ne cite sa propre URL en racontant
    // s'être fait arnaquer.
    //
    // Les emails et téléphones restent comptabilisés (le compteur alimente la
    // modération et les statistiques), mais leur mise en liste noire passe
    // obligatoirement par `promoteReportToBlacklist`, c'est-à-dire par un
    // modérateur qui a lu le signalement.
    const canAutoBlacklist = entity.type === "url";


    try {
      const count = await incrementEntityReportCount(entity, reportId);

      if (canAutoBlacklist && count >= AUTO_BLACKLIST_THRESHOLD) {
        await addToBlacklist(
          entity.value,
          entity.type,
          `Signalé par ${count} personnes indépendantes`,
          "auto-corroboration",
        );
        promoted.push(entity);
      }
    } catch (err) {
      // Un échec ici ne doit jamais faire échouer l'enregistrement du
      // signalement lui-même : la victime a déjà rempli le formulaire.
      console.error(
        `[feedback] Impossible de comptabiliser ${entity.type} du signalement #${reportId} :`,
        err,
      );
    }
  }

  return promoted;
}

/**
 * Incrémente le compteur de signalements d'une entité et renvoie son total.
 *
 * `report_ids` empêche le double comptage : un même signalement ne peut pas
 * faire monter deux fois le compteur, et une personne qui soumettrait dix fois
 * le même formulaire ne franchira pas le seuil à elle seule.
 */
/**
 * Signature de la fonction RPC créée par
 * `supabase/migrations/20260714_scam_entity_reports.sql`.
 *
 * `types/supabase.ts` est généré depuis le schéma déployé : tant que la
 * migration n'est pas appliquée, le type de `supabase.rpc` ignore cette
 * fonction. On la déclare donc explicitement ici. Après application de la
 * migration, `npm run types:supabase` régénère les types et ce cast devient
 * superflu — mais il reste correct.
 */
type IncrementEntityRpc = (
  fn: "increment_scam_entity_report",
  args: { p_value: string; p_type: string; p_report_id: number },
) => Promise<{ data: number | null; error: { message: string } | null }>;

async function incrementEntityReportCount(
  entity: PromotedEntity,
  reportId: number,
): Promise<number> {
  const supabase = createServerSupabaseClient();
  const rpc = supabase.rpc.bind(supabase) as unknown as IncrementEntityRpc;

  const { data, error } = await rpc("increment_scam_entity_report", {
    p_value: entity.value.toLowerCase().trim(),
    p_type: entity.type,
    p_report_id: reportId,
  });

  if (error) throw new Error(error.message);
  return data ?? 0;
}
