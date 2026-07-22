'use client';

import React from 'react';
import { mergeRegistryNodes, type JsonLdNode } from '@/lib/blog/jsonld';

export type { JsonLdNode };

type Registry = {
  nodes: JsonLdNode[];
  push: (node: JsonLdNode) => void;
};

const RegistryContext = React.createContext<Registry>({
  nodes: [],
  push: () => {},
});

export function JsonLdProvider({
  children,
  initialNodes = [],
}: {
  children: React.ReactNode;
  initialNodes?: JsonLdNode[];
}) {
  const registry = React.useMemo<Registry>(() => {
    const reg: Registry = {
      nodes: initialNodes,
      push: (node) => {
        reg.nodes = mergeNode(reg.nodes, node);
      },
    };
    return reg;
  }, [initialNodes]);

  return (
    <RegistryContext.Provider value={registry}>
      {children}
    </RegistryContext.Provider>
  );
}

export function useJsonLd(): Registry {
  return React.useContext(RegistryContext);
}

export function JsonLdScript(): React.ReactElement | null {
  const { nodes } = useJsonLd();
  const merged = mergeRegistryNodes(nodes);

  if (merged.length === 0) return null;

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(merged) }}
    />
  );
}

function nodeName(node: JsonLdNode): string {
  return String(node.name ?? '').toLowerCase();
}

function claimReviewName(node: JsonLdNode): string {
  const claimReviewed = node.claimReviewed;
  if (claimReviewed && typeof claimReviewed === 'object') {
    return String((claimReviewed as Record<string, unknown>).name ?? '').toLowerCase();
  }
  return '';
}

function mergeNode(nodes: JsonLdNode[], node: JsonLdNode): JsonLdNode[] {
  if (node['@type'] === 'Question') {
    const name = nodeName(node);
    const exists = nodes.some(
      (n) => n['@type'] === 'Question' && nodeName(n) === name,
    );
    if (exists) return nodes;
  }
  if (node['@type'] === 'HowTo') {
    const name = nodeName(node);
    const exists = nodes.some(
      (n) => n['@type'] === 'HowTo' && nodeName(n) === name,
    );
    if (exists) return nodes;
  }
  if (node['@type'] === 'ClaimReview') {
    const claim = claimReviewName(node);
    const exists = nodes.some(
      (n) => n['@type'] === 'ClaimReview' && claimReviewName(n) === claim,
    );
    if (exists) return nodes;
  }
  return [...nodes, node];
}
