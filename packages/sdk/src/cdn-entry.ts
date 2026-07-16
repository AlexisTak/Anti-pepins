/**
 * @file cdn-entry.ts
 *
 * Point d'entrée du bundle CDN (IIFE global `AntiPepins`).
 * Séparé de `index.ts` car un build IIFE/UMD n'accepte qu'un point d'entrée
 * unique — ce fichier réexporte tout ce que `<script src=".../sdk/v*.js">`
 * doit exposer sur `window.AntiPepins`.
 */

export * from './index';
export { Widget } from './widget';
