import { randomUUID } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

// UUID aléatoire généré à la première ouverture, stocké dans le Keystore/Keychain —
// jamais un identifiant publicitaire, jamais corrélé à autre chose (plan_mobile.md
// section 7). Sert uniquement à limiter les abus par appareil côté serveur.
const DEVICE_ID_KEY = 'anti-pepins.device-id';

let cached: string | null = null;

export async function getOrCreateDeviceId(): Promise<string> {
  if (cached) return cached;

  const existing = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (existing) {
    cached = existing;
    return existing;
  }

  const generated = randomUUID();
  await SecureStore.setItemAsync(DEVICE_ID_KEY, generated);
  cached = generated;
  return generated;
}
