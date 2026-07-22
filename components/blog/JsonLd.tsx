'use client';

import React, { useCallback, useMemo, useState } from 'react';

export type JsonLdNode = Record<string, unknown>;

type RegistryContextValue = {
  nodes: JsonLdNode[];
  push: (node: JsonLdNode) => void;
};

const RegistryContext = React.createContext<RegistryContextValue>({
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
  const [nodes, setNodes] = useState<JsonLdNode[]>(initialNodes);

  const push = useCallback((node: JsonLdNode) => {
    setNodes((prev) => {
      if (node['@type'] === 'Question') {
        const name = String(node.name ?? '');
        const exists = prev.some(
          (n) =>
            n['@type'] === 'Question' && String(n.name ?? '').toLowerCase() === name.toLowerCase(),
        );
        if (exists) return prev;
      }
      return [...prev, node];
    });
  }, []);

  const value = useMemo(() => ({ nodes, push }), [nodes, push]);

  return (
    <RegistryContext.Provider value={value}>{children}</RegistryContext.Provider>
  );
}

export function useJsonLd(): RegistryContextValue {
  return React.useContext(RegistryContext);
}

export function JsonLdScript(): React.ReactElement | null {
  const { nodes } = useJsonLd();
  const merged = useMemo(() => mergeNodes(nodes), [nodes]);

  if (merged.length === 0) return null;

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(merged) }}
    />
  );
}

function dedupeQuestions(questions: JsonLdNode[]): JsonLdNode[] {
  const seen = new Set<string>();
  return questions.filter((q) => {
    const name = String(q.name ?? '').toLowerCase();
    if (seen.has(name)) return false;
    seen.add(name);
    return true;
  });
}

function mergeNodes(nodes: JsonLdNode[]): JsonLdNode[] {
  const questions: JsonLdNode[] = [];
  const others: JsonLdNode[] = [];

  for (const node of nodes) {
    if (node['@type'] === 'Question') {
      questions.push(node);
    } else {
      others.push(node);
    }
  }

  const result: JsonLdNode[] = [...others];

  if (questions.length > 0) {
    result.unshift({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: dedupeQuestions(questions),
    });
  }

  return result;
}
