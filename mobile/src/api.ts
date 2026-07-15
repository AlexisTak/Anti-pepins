/**
 * Client HTTP vers l'API mobile Anti-Pépins (/api/mobile/v1/).
 *
 * Chaque requête embarque :
 *  - x-device-id : UUID persisté, clé de rate limiting côté serveur
 *  - x-app-key   : clé partagée (si configurée via app.json > extra.appKey)
 */

import Constants from 'expo-constants';
import type { MobileConfigResponse, MobileConfigFeatures } from '@anti-pepins/shared';
import { getApiUrl, getDeviceId } from './storage';
import type { AnalysisResult, AnalyzableType, ApiSuccess } from './types';

class ApiRequestError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export { ApiRequestError };

function getAppKey(): string | undefined {
  const extra = Constants.expoConfig?.extra as { appKey?: string } | undefined;
  return typeof extra?.appKey === 'string' && extra.appKey.length > 0
    ? extra.appKey
    : undefined;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const [baseUrl, deviceId] = await Promise.all([getApiUrl(), getDeviceId()]);
  const appKey = getAppKey();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-device-id':  deviceId,
    ...(appKey ? { 'x-app-key': appKey } : {}),
  };

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, { ...init, headers });
  } catch {
    throw new ApiRequestError(
      'Impossible de joindre le serveur. Vérifiez votre connexion et l’URL de l’API dans les réglages.',
      0,
    );
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      body !== null && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `Erreur serveur (${response.status})`;
    throw new ApiRequestError(message, response.status);
  }

  return body as T;
}

export async function analyzeValue(
  value: string,
  type?: AnalyzableType,
  context?: string,
): Promise<AnalysisResult> {
  const response = await request<ApiSuccess<AnalysisResult>>('/api/mobile/v1/analyze', {
    method: 'POST',
    body:   JSON.stringify({ value, type, context }),
  });
  return response.data;
}

export async function reportAnalysis(analysisId: string, details?: string): Promise<void> {
  await request<ApiSuccess<null>>('/api/mobile/v1/report', {
    method: 'POST',
    body:   JSON.stringify({ analysisId, details }),
  });
}

export async function registerPushToken(
  token: string,
  platform: 'ios' | 'android',
): Promise<void> {
  await request<ApiSuccess<null>>('/api/mobile/v1/push-token', {
    method: 'POST',
    body:   JSON.stringify({ token, platform }),
  });
}

export async function unregisterPushToken(): Promise<void> {
  await request<ApiSuccess<null>>('/api/mobile/v1/push-token', {
    method: 'DELETE',
  });
}

export interface RemoteConfig {
  readonly minAppVersion: string;
  readonly features: MobileConfigFeatures;
}

export async function getRemoteConfig(): Promise<RemoteConfig> {
  const response = await request<MobileConfigResponse>('/api/mobile/v1/config');
  return response.data;
}
