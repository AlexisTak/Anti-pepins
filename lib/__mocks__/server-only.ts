// Sous Jest (environnement Node pur, sans le bundler webpack de Next.js), le
// vrai paquet `server-only` lève systématiquement une erreur — c'est
// normalement le bundler qui le remplace par un no-op côté build serveur.
// Jest n'a pas cette étape : on le mappe donc vers ce stub inoffensif.
export {};
