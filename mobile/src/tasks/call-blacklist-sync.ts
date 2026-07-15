/**
 * Tâche background pour synchroniser la blacklist des numéros de téléphone.
 *
 * Exécutée périodiquement (24h) via expo-background-task pour maintenir
 * à jour la liste des numéros bloqués pour le Call Screening Android.
 */

import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { syncCallBlacklist } from '../blacklist-sync';

const BACKGROUND_SYNC_TASK = 'call-blacklist-sync';

/**
 * Définition de la tâche background (scope global requis).
 */
TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
  try {
    const result = await syncCallBlacklist();
    if (result.synced) {
      console.log(`Call blacklist sync completed: ${result.count} numbers`);
      return BackgroundTask.BackgroundTaskResult.Success;
    } else {
      console.warn('Call blacklist sync failed, will retry next period');
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  } catch (error) {
    console.error('Call blacklist background sync error:', error);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/**
 * Enregistrement de la tâche background de sync de la blacklist.
 *
 * Période : 24h (86400s) - minimum requis par expo-background-task
 * Résultat : silencieux (succès/échec loggué mais ne bloque pas l'app)
 */
export async function registerCallBlacklistSync() {
  await BackgroundTask.registerTaskAsync(BACKGROUND_SYNC_TASK, {
    minimumInterval: 86400, // 24 heures
  });
}
