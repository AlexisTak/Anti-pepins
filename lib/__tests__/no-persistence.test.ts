/** @jest-environment node */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

function sourceFiles(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(tsx?|jsx?)$/.test(path) && !/\.(test|spec)\./.test(path) ? [path] : [];
  });
}

it('ships no admin routes or database client dependencies', () => {
  for (const removed of ['app/admin', 'app/api/admin', 'lib/supabase.ts', 'lib/supabase/server.ts']) {
    expect(existsSync(removed)).toBe(false);
  }
  for (const path of ['package.json', 'mobile/package.json']) {
    const manifest = JSON.parse(readFileSync(path, 'utf8'));
    const dependencies = { ...manifest.dependencies, ...manifest.devDependencies };
    for (const name of Object.keys(dependencies)) {
      expect(name).not.toMatch(/^(?:@supabase\/|@upstash\/|expo-sqlite$|nodemailer$)/);
    }
  }
});

it('does not reintroduce a database client in executable app or mobile source', () => {
  const pattern = /(?:@supabase\/|@upstash\/|expo-sqlite|@\/lib\/supabase|@\/types\/supabase|\bcreateServerSupabaseClient\s*\()/;
  const offenders = ['app', 'components', 'lib', 'hooks', 'store', 'mobile/src', 'mobile/app']
    .filter((root) => existsSync(root))
    .flatMap(sourceFiles)
    .filter((path) => pattern.test(readFileSync(path, 'utf8')));
  expect(offenders).toEqual([]);
});
