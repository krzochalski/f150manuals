/**
 * Client-facing formatter — delegates to shared structureManualText.
 * Prefer stored node.content.blocks when available.
 */
export {
  structureManualText as formatManualText,
  structureManualText,
  buildChapterContent,
  trimBleedText,
  blocksToSearchText,
  type ContentBlock,
  type ChapterContent,
  type ManualBlock,
  type StructureOptions,
} from "./manual-content";
