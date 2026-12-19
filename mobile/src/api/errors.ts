// Messages distincts par catégorie d'erreur réseau (lot B, plan_mobile.md section 8) —
// une victime stressée doit comprendre pourquoi ça n'a pas marché, pas voir "Error: fetch failed".

export type ApiErrorKind = 'network' | 'timeout' | 'unauthorized' | 'rate-limited' | 'unavailable' | 'server' | 'unknown';

const MESSAGES: Readonly<Record<ApiErrorKind, string>> = {
  network: 'Pas de connexion internet. Vérifiez votre réseau et réessayez.',
  timeout: "La vérification prend trop de temps. Réessayez dans un instant.",
  unauthorized: "Problème de configuration de l'application. Réessayez plus tard.",
  'rate-limited': 'Trop de vérifications en peu de temps. Patientez une minute.',
  unavailable: "L’analyse n’est pas disponible dans l’application pour le moment. Utilisez le site ou réessayez plus tard.",
  server: "Le service est momentanément indisponible. Réessayez dans un instant.",
  unknown: "Une erreur inattendue s'est produite. Réessayez.",
};

export class ApiError extends Error {
  constructor(public readonly kind: ApiErrorKind, cause?: unknown) {
    super(MESSAGES[kind]);
    this.name = 'ApiError';
    this.cause = cause;
  }
}

export function toApiError(status: number): ApiError {
  if (status === 401 || status === 403) return new ApiError('unauthorized');
  if (status === 429) return new ApiError('rate-limited');
  if (status === 503) return new ApiError('unavailable');
  if (status >= 500) return new ApiError('server');
  return new ApiError('unknown');
}
