# Task 3 Review — Écran "Protection appels"

## Spec Compliance: ✅

Tous les requirements du brief sont implémentés :

- ✅ Toggle principal avec demande de rôle si absent (`handleToggleMain` ligne 55-61)
- ✅ Règles de blocage ARCEP + blacklist avec toggles individuels (lignes 131-163)
- ✅ Journal des appels bloqués avec bouton "Débloquer" par entrée (lignes 166-201)
- ✅ Liste blanche avec bouton "Rebloquer" (lignes 203-224)
- ✅ Carte explicative avec limite VoIP et traitement local (lignes 226-237)
- ✅ UI dark mode alignée sur `theme.ts` (usage cohérent de `colors` et `spacing`)
- ✅ Hook `useCallScreening` correctement consommé (toutes les méthodes exportées utilisées)
- ✅ Gestion des états loading, error, busy (lignes 92-106, `busy` passé aux Switch)

## Code Quality: ⚠️ (issues: 2)

## Findings

- **[Important]** `busy` state déclaré (ligne 32) mais jamais mis à jour — les handlers `handleUnblock` et `handleReblock` n'encapsulent pas l'async avec `setBusy(true/false)`. Résultat : les Switch passent `disabled={busy}` mais le flag reste toujours `false`, aucun feedback visuel pendant les opérations async.

- **[Minor]** Pas de try/catch dans `handleUnblock` (lignes 63-67) et `handleReblock` (lignes 87-90) — une erreur natif laisserait l'UI dans un état incohérent (state mis à jour alors que l'opération a échoué).

- **[Minor]** `keyExtractor` du FlatList (ligne 181) utilise `${item.number}-${item.timestamp}` — risque de collision si un même numéro est bloqué plusieurs fois au même timestamp (rare mais possible).

## Verdict

**Needs fixes** — Corriger le `busy` state et ajouter la gestion d'erreur dans les handlers avant merge.

```bash
# Correctif suggéré pour handleUnblock :
const handleUnblock = async (number: string) => {
  setBusy(true);
  try {
    await addToWhitelist(number);
    setBlockedCalls((prev) => prev.filter((c) => c.number !== number));
    setWhitelist((prev) => [...prev, number]);
  } catch (err) {
    Alert.alert('Erreur', "Impossible de débloquer le numéro");
  } finally {
    setBusy(false);
  }
};
```

Même pattern à appliquer à `handleReblock` et `handleClearLog`.
