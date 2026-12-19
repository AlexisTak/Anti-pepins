import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function brandIconDataUrl(): Promise<string> {
  const icon = await readFile(join(process.cwd(), 'public', 'brand-icon.png'));
  return 'data:image/png;base64,' + icon.toString('base64');
}
