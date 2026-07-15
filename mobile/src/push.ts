/**
 * Notifications push (alertes arnaques).
 *
 * Opt-in explicite uniquement (RGPD) : rien n'est demandé au lancement, tout
 * part du switch dans Réglages. L'activation demande la permission système,
 * récupère le token Expo et l'envoie au backend ; la désactivation supprime
 * le token côté serveur (retrait du consentement).
 */

import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { registerPushToken, unregisterPushToken } from './api';

export class PushRegistrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PushRegistrationError';
  }
}

function getEasProjectId(): string | undefined {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  // Placeholder du scaffold tant que le projet EAS n'est pas créé.
  if (!projectId || projectId.startsWith('__')) return undefined;
  return projectId;
}

/**
 * Active les notifications : permission système → token Expo → backend.
 * Lève PushRegistrationError avec un message affichable en cas d'échec.
 */
export async function enablePushNotifications(): Promise<void> {
  if (!Device.isDevice) {
    throw new PushRegistrationError(
      'Les notifications push nécessitent un appareil physique.',
    );
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('alerts', {
      name:       'Alertes arnaques',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  const permission = existing.granted
    ? existing
    : await Notifications.requestPermissionsAsync();

  if (!permission.granted) {
    throw new PushRegistrationError(
      'Permission refusée. Autorisez les notifications dans les réglages du téléphone.',
    );
  }

  const projectId = getEasProjectId();
  if (projectId === undefined) {
    throw new PushRegistrationError(
      "Projet EAS non configuré (extra.eas.projectId dans app.json) — requis pour le token push.",
    );
  }

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });

  await registerPushToken(token, Platform.OS === 'ios' ? 'ios' : 'android');
}

/** Retire le consentement : supprime le token côté serveur. */
export async function disablePushNotifications(): Promise<void> {
  await unregisterPushToken();
}
