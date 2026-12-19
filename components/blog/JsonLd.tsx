import React from 'react';
import { mergeRegistryNodes, type JsonLdNode } from '@/lib/blog/jsonld';

export type { JsonLdNode };

export function JsonLdProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function JsonLdScript({
  nodes,
}: {
  nodes: JsonLdNode[];
}): React.ReactElement | null {
  const merged = mergeRegistryNodes(nodes);

  if (merged.length === 0) return null;

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(merged).replace(/</g, '\\u003c') }}
    />
  );
}
