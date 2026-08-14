// Metro inline les variables préfixées EXPO_PUBLIC_ au build — voir .env.example.
// La clé API n'est pas un secret utilisateur (option A, plan_mobile.md section 4.3) :
// une clé applicative dédiée, révocable, quota limité. Son extraction d'un APK est un
// risque accepté, pas une fuite de données personnelles.

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://anti-pepins.biscuits-ia.com';

export const API_KEY = process.env.EXPO_PUBLIC_API_KEY ?? '';

export function assertApiConfigured(): void {
  if (!API_KEY) {
    console.warn(
      'EXPO_PUBLIC_API_KEY manquante : les appels à /api/sdk/v1/analyze échoueront (401). ' +
        'Voir mobile/.env.example.',
    );
  }
}
