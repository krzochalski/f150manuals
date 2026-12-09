/** Must match the options used when building public/content/search-index.json */
export const SEARCH_INDEX_OPTIONS = {
  fields: ["title", "text"] as string[],
  storeFields: ["title", "path", "sourcePdf", "pageStart"] as string[],
  searchOptions: {
    boost: { title: 3 },
    fuzzy: 0.2 as number,
    prefix: true,
  },
};

export interface SearchHit {
  id: string;
  title: string;
  path: string;
  sourcePdf: string;
  pageStart: number;
  score: number;
}
