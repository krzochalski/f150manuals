export type SourcePdfId = "owners" | "towing" | "spec";

export interface ManualNode {
  id: string;
  title: string;
  slug: string;
  path: string;
  sourcePdf: SourcePdfId;
  pageStart: number; // 1-based inclusive
  pageEnd: number; // 1-based inclusive
  text: string;
  children: ManualNode[];
  /** When set, node is engine-specific; UI keeps 5.0L by default. */
  engineFilter?: string | null;
}

export interface IngestOptions {
  only?: SourcePdfId | "all";
  skipImages: boolean;
  pageRange?: { start: number; end: number };
  outDir: string;
  pdfDir: string;
}
