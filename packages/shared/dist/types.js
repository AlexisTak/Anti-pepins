/**
 * Types sérialisables partagés entre le backend Next.js et l'app mobile.
 *
 * Ce fichier contient UNIQUEMENT le sous-ensemble de données qui transitent
 * sur le réseau (/api/mobile/v1) ou qui sont persistés localement sur le
 * mobile. Il ne doit pas dépendre de modules spécifiques au backend (Supabase,
 * Mistral, etc.) ni du runtime React Native.
 */
export {};
