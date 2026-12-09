/** Must match the options used when building public/content/search-index.json */
export const SEARCH_INDEX_OPTIONS = {
  fields: ["title", "text"],
  storeFields: ["title", "path", "sourcePdf", "pageStart"],
  searchOptions: {
    boost: { title: 3 },
    fuzzy: 0.2,
    prefix: true,
  },
} as const;

export interface SearchHit {
  id: string;
  title: string;
  path: string;
  sourcePdf: string;
  pageStart: number;
  score: number;
}
