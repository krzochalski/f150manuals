/**
 * Ingest-side re-exports + tree helpers for structuring owners chapters.
 */
export {
  structureManualText,
  buildChapterContent,
  trimBleedText,
  blocksToSearchText,
  type ContentBlock,
  type ChapterContent,
} from "../../lib/manual-content";

import {
  buildChapterContent,
  structureManualText,
  trimBleedText,
  type ContentBlock,
} from "../../lib/manual-content";
import type { ManualNode } from "./types";

function walk(nodes: ManualNode[], fn: (n: ManualNode, siblings: ManualNode[]) => void) {
  function visit(list: ManualNode[]) {
    for (let i = 0; i < list.length; i++) {
      const n = list[i]!;
      fn(n, list.slice(i + 1));
      if (n.children.length) visit(n.children);
    }
  }
  visit(nodes);
}

/** Next sibling titles at same level (for bleed trim). */
export function nextSiblingTitles(siblingsAfter: ManualNode[]): string[] {
  return siblingsAfter.slice(0, 3).map((s) => s.title);
}

/**
 * Structure raw page texts into content.blocks for every node.
 * Prefer per-page structuring so figures get correct page numbers.
 */
export function attachStructuredContent(
  nodes: ManualNode[],
  pageText: Map<number, string>,
): void {
  walk(nodes, (n, siblingsAfter) => {
    const nextTitles = nextSiblingTitles(siblingsAfter);
    const blocks: ContentBlock[] = [];
    const rawChunks: string[] = [];

    for (let p = n.pageStart; p <= n.pageEnd; p++) {
      let pageRaw = pageText.get(p) ?? "";
      // Bleed trim mainly matters on the last page of a range
      if (p === n.pageEnd && nextTitles.length) {
        pageRaw = trimBleedText(pageRaw, nextTitles);
      }
      if (!pageRaw.trim()) continue;
      rawChunks.push(pageRaw);
      blocks.push(...structureManualText(pageRaw, { page: p }));
    }

    n.text = rawChunks.join("\n\n").trim();
    n.content = buildChapterContent(blocks);
  });
}

/** Build printed-page → best leaf path map for cross-refs. */
export function buildPagePathIndex(nodes: ManualNode[]): Map<number, string> {
  const map = new Map<number, string>();

  function visit(list: ManualNode[]) {
    for (const n of list) {
      if (n.children.length) {
        visit(n.children);
      } else {
        for (let p = n.pageStart; p <= n.pageEnd; p++) {
          if (!map.has(p)) map.set(p, n.path);
        }
      }
      // Parents fill gaps only if no leaf claimed the page
      for (let p = n.pageStart; p <= n.pageEnd; p++) {
        if (!map.has(p)) map.set(p, n.path);
      }
    }
  }
  visit(nodes);
  return map;
}

/** Resolve crossRef.page → path using the page index. */
export function resolveCrossRefs(nodes: ManualNode[], pageIndex: Map<number, string>): void {
  walk(nodes, (n) => {
    if (!n.content?.blocks.length) return;
    for (const b of n.content.blocks) {
      if (b.type === "crossRef" && b.page != null && !b.path) {
        const path = pageIndex.get(b.page);
        if (path) b.path = path;
      }
    }
  });
}

export function contentCoverageStats(nodes: ManualNode[]): {
  nodes: number;
  withContent: number;
  emptyLeaves: number;
  figuresOnly: number;
  blockCounts: Record<string, number>;
  pagesCovered: Set<number>;
} {
  let total = 0;
  let withContent = 0;
  let emptyLeaves = 0;
  let figuresOnly = 0;
  const blockCounts: Record<string, number> = {};
  const pagesCovered = new Set<number>();

  walk(nodes, (n) => {
    total++;
    for (let p = n.pageStart; p <= n.pageEnd; p++) pagesCovered.add(p);
    if (n.content?.blocks.length) {
      withContent++;
      if (n.content.figuresOnly) figuresOnly++;
      for (const b of n.content.blocks) {
        blockCounts[b.type] = (blockCounts[b.type] ?? 0) + 1;
      }
    } else if (!n.children.length) {
      emptyLeaves++;
    }
  });

  return { nodes: total, withContent, emptyLeaves, figuresOnly, blockCounts, pagesCovered };
}
