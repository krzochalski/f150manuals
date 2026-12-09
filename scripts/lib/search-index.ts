import MiniSearch from "minisearch";
import type { ManualNode } from "./types";

export interface SearchDoc {
  id: string;
  title: string;
  path: string;
  sourcePdf: string;
  pageStart: number;
  text: string;
}

function collectDocs(nodes: ManualNode[], out: SearchDoc[] = []): SearchDoc[] {
  for (const n of nodes) {
    if (n.text.trim()) {
      out.push({
        id: n.id,
        title: n.title,
        path: n.path,
        sourcePdf: n.sourcePdf,
        pageStart: n.pageStart,
        text: n.text.slice(0, 20000),
      });
    }
    if (n.children.length) collectDocs(n.children, out);
  }
  return out;
}

export function buildSearchIndexJson(trees: ManualNode[]): object {
  const docs = collectDocs(trees.flatMap((t) => [t]));
  // Flatten if callers pass roots arrays
  const all = trees.length && trees[0] && "children" in trees[0] ? collectDocs(trees) : docs;

  const mini = new MiniSearch<SearchDoc>({
    fields: ["title", "text"],
    storeFields: ["title", "path", "sourcePdf", "pageStart"],
    searchOptions: { boost: { title: 3 }, fuzzy: 0.2, prefix: true },
  });
  mini.addAll(all);
  return mini.toJSON();
}
