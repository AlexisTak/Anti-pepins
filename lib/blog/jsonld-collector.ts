import type { JsonLdNode } from './jsonld';

export function createJsonLdCollector(initialNodes: JsonLdNode[] = []) {
  const nodes: JsonLdNode[] = [...initialNodes];
  return {
    nodes,
    push: (node: JsonLdNode) => {
      nodes.push(node);
    },
  };
}

export type JsonLdCollector = ReturnType<typeof createJsonLdCollector>;
