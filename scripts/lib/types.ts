import type { ChapterContent } from "../../lib/manual-content";

export type SourcePdfId = "owners" | "towing" | "spec";

export type { ChapterContent, ContentBlock } from "../../lib/manual-content";

export interface ManualNode {
  id: string;
  title: string;
  slug: string;
  path: string;
  sourcePdf: SourcePdfId;
  pageStart: number; // 1-based inclusive
  pageEnd: number; // 1-based inclusive
  /** Raw extracted text (search / debug). */
  text: string;
  /** Structured reflow blocks for Read mode. */
  content?: ChapterContent;
  children: ManualNode[];
  /** When set, node is engine-specific; UI keeps 5.0L by default. */
  engineFilter?: string | null;
}

export interface IngestOptions {
  only?: SourcePdfId | "all";
  skipImages: boolean;
  /** Skip cropped E#### figure extraction. */
  skipFigures: boolean;
  /** Re-write existing figure WebPs (e.g. after crop algorithm change). */
  forceFigures: boolean;
  pageRange?: { start: number; end: number };
  outDir: string;
  pdfDir: string;
}
