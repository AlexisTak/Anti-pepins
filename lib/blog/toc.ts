import type { HeadingNode } from './types';

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'heading'
  );
}

export function extractHeadings(mdxSource: string): HeadingNode[] {
  const lines = mdxSource.split('\n');
  const root: HeadingNode[] = [];
  const seen = new Map<string, number>();
  let lastH2: HeadingNode | null = null;

  for (const line of lines) {
    const match = line.match(/^(#{2,3})\s+(.+)$/);
    if (!match) continue;

    const level = match[1].length;
    const text = match[2].trim();
    let id = slugify(text);

    const count = (seen.get(id) ?? 0) + 1;
    seen.set(id, count);
    if (count > 1) {
      id = `${id}-${count - 1}`;
    }

    const node: HeadingNode = { level, id, text, children: [] };

    if (level === 2) {
      root.push(node);
      lastH2 = node;
    } else if (level === 3 && lastH2) {
      lastH2.children.push(node);
    } else if (level === 3) {
      root.push(node);
    }
  }

  return root;
}
