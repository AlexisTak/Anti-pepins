"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { HeadingNode } from '@/lib/blog/types';

interface TableOfContentsProps {
  headings: HeadingNode[];
}

function flattenHeadings(nodes: HeadingNode[]): HeadingNode[] {
  const result: HeadingNode[] = [];
  for (const node of nodes) {
    result.push(node);
    result.push(...flattenHeadings(node.children));
  }
  return result;
}

export function TableOfContents({
  headings,
}: TableOfContentsProps): React.ReactElement | null {
  const flat = flattenHeadings(headings);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (flat.length === 0 || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-80px 0px -60% 0px", threshold: 0 },
    );

    for (const heading of flat) {
      const element = document.getElementById(heading.id);
      if (element) observer.observe(element);
    }

    return () => observer.disconnect();
  }, [flat]);

  if (flat.length === 0) return null;

  return (
    <nav aria-label="Table des matières" className="sticky top-24">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">
        Sur cette page
      </h2>
      <ul className="space-y-2 border-l border-slate-200">
        {flat.map((heading) => (
          <li
            key={heading.id}
            className={heading.level === 3 ? 'ml-4' : ''}
          >
            <Link
              href={`#${heading.id}`}
              className={`block pl-4 text-sm leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded ${
                activeId === heading.id
                  ? 'border-l-2 border-brand-600 font-semibold text-brand-700 -ml-[2px]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {heading.text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
