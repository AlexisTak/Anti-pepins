/**
 * @file app/api/__tests__/rate-limit-scopes.test.ts
 *
 * Garde-fou statique. Les deux règles vérifiées ici ne se voient pas à
 * l'exécution : un compteur partagé ne casse rien tant que le trafic reste
 * faible, il se contente d'épuiser le quota plus vite que prévu. En production
 * cela s'est traduit par des 429 en cascade dans le panel admin.
 *
 * On lit donc la source, faute de pouvoir l'observer autrement.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const API_ROOT = join(process.cwd(), 'app', 'api');

function collectRouteFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === '__tests__') continue;
      found.push(...collectRouteFiles(full));
    } else if (entry === 'route.ts') {
      found.push(full);
    }
  }
  return found;
}

const routeFiles = collectRouteFiles(API_ROOT);

describe('clés de rate limiting', () => {
  it('trouve bien les routes à inspecter', () => {
    expect(routeFiles.length).toBeGreaterThan(10);
  });

  it('n’utilise jamais l’IP nue comme identifiant de compteur', () => {
    // `checkRateLimit(getClientIp(req), …)` produit la clé Redis `rl:<ip>`,
    // identique pour toutes les routes qui l'écrivent ainsi.
    const offenders = routeFiles.filter((file) =>
      /checkRateLimit\(\s*getClientIp\(/.test(readFileSync(file, 'utf8')),
    );

    expect(offenders).toEqual([]);
  });

  it('donne une portée unique à chaque appel de guardAdminRoute', () => {
    const seen = new Map<string, string[]>();

    for (const file of routeFiles) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/scope:\s*['"`]([^'"`]+)['"`]/g)) {
        const scope = match[1];
        seen.set(scope, [...(seen.get(scope) ?? []), file]);
      }
    }

    // Sans cette borne, le test passerait aussi si la regex ne trouvait plus
    // rien — un test toujours vert ne protège de rien.
    expect(seen.size).toBeGreaterThanOrEqual(20);

    const duplicated = [...seen.entries()].filter(([, files]) => files.length > 1);
    expect(duplicated).toEqual([]);
  });
});
