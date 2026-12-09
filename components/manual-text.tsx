import Link from "next/link";
import { CroppedFigure } from "@/components/cropped-figure";
import {
  formatManualText,
  type ContentBlock,
  type ChapterContent,
} from "@/lib/format-manual-text";

function BlockView({
  block,
  sourcePdf,
  title,
}: {
  block: ContentBlock;
  sourcePdf?: string;
  title?: string;
}) {
  switch (block.type) {
    case "heading":
      return (
        <h3
          className={
            block.level === 1
              ? "mt-6 text-lg font-bold tracking-wide text-foreground first:mt-0"
              : "mt-5 text-base font-semibold tracking-wide text-foreground first:mt-0"
          }
        >
          {block.text}
        </h3>
      );
    case "warning":
      return (
        <aside className="mt-4 rounded-lg border border-danger/60 bg-danger/10 px-3 py-3">
          <p className="text-xs font-bold tracking-[0.12em] text-danger uppercase">
            Warning
          </p>
          <p className="mt-1 text-[15px] leading-relaxed text-foreground">{block.text}</p>
        </aside>
      );
    case "caution":
      return (
        <aside className="mt-4 rounded-lg border border-caution/60 bg-caution/10 px-3 py-3">
          <p className="text-xs font-bold tracking-[0.12em] text-caution uppercase">
            Caution
          </p>
          <p className="mt-1 text-[15px] leading-relaxed text-foreground">{block.text}</p>
        </aside>
      );
    case "note":
      return (
        <aside className="mt-4 rounded-lg border border-border bg-surface-2 px-3 py-3">
          <p className="text-xs font-bold tracking-[0.12em] text-muted uppercase">Note</p>
          <p className="mt-1 text-[15px] leading-relaxed text-foreground">{block.text}</p>
        </aside>
      );
    case "list":
      return block.ordered ? (
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed">
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ol>
      ) : (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    case "procedure":
      return (
        <ol className="manual-procedure mt-4 space-y-3 pl-0">
          {block.steps.map((step) => (
            <li key={step.n} className="flex gap-3 text-[15px] leading-relaxed">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-fg">
                {step.n}
              </span>
              <span className="pt-0.5">{step.text}</span>
            </li>
          ))}
        </ol>
      );
    case "table":
      return (
        <div className="mt-4 overflow-x-auto rounded-lg border border-border">
          {block.title && (
            <div className="border-b border-border bg-surface-2 px-3 py-2 text-xs font-semibold tracking-wide text-accent uppercase">
              {block.title}
            </div>
          )}
          <table className="w-full min-w-[16rem] border-collapse text-left text-sm">
            {block.headers && block.headers.length > 0 && (
              <thead>
                <tr className="border-b border-border bg-surface">
                  {block.headers.map((h, i) => (
                    <th key={i} className="px-3 py-2 font-semibold text-foreground">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {block.rows.map((row, ri) => (
                <tr key={ri} className="border-t border-border odd:bg-surface">
                  {row.map((cell, ci) => (
                    <td
                      key={ci}
                      className={`px-3 py-2 align-top leading-snug ${
                        ci === 0 ? "whitespace-nowrap font-medium text-foreground" : "text-muted"
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "figure":
      if (!sourcePdf) {
        return (
          <p className="mt-2 text-center text-xs text-muted italic">
            {block.artId}
            {block.caption ? ` — ${block.caption}` : ""}
          </p>
        );
      }
      return (
        <CroppedFigure
          src={block.src}
          page={block.page}
          sourcePdf={sourcePdf}
          artId={block.artId}
          caption={block.caption}
          title={title ?? block.artId ?? `Page ${block.page}`}
        />
      );
    case "crossRef":
      if (block.path) {
        return (
          <p className="mt-3 text-[15px] leading-relaxed">
            See{" "}
            <Link href={`/section/${block.path}`} className="font-medium text-accent underline">
              {block.label}
            </Link>
            {block.page != null ? (
              <span className="text-muted"> (page {block.page})</span>
            ) : null}
          </p>
        );
      }
      return (
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          See {block.label}
          {block.page != null ? ` (page ${block.page})` : ""}
        </p>
      );
    case "caption":
      return <p className="mt-2 text-center text-xs text-muted italic">{block.text}</p>;
    case "paragraph":
    default:
      return (
        <p className="mt-3 text-[15px] leading-[1.65] text-foreground/95 first:mt-0">
          {"text" in block ? block.text : null}
        </p>
      );
  }
}

export function ManualBlocks({
  blocks,
  sourcePdf,
  title,
}: {
  blocks: ContentBlock[];
  sourcePdf?: string;
  title?: string;
}) {
  if (!blocks.length) {
    return <p className="text-muted">No extracted text for this node.</p>;
  }
  // Deduplicate identical art crops; keep distinct E#### figures even on one page.
  const seenFigures = new Set<string>();
  const rendered: ContentBlock[] = [];
  for (const block of blocks) {
    if (block.type === "figure") {
      const key = block.src || block.artId || `page-${block.page}`;
      if (seenFigures.has(key)) {
        if (block.caption) {
          rendered.push({ type: "caption", text: block.caption });
        }
        continue;
      }
      seenFigures.add(key);
    }
    rendered.push(block);
  }
  return (
    <div className="manual-prose max-w-prose">
      {rendered.map((block, i) => (
        <BlockView key={i} block={block} sourcePdf={sourcePdf} title={title} />
      ))}
    </div>
  );
}

/** Prefer stored chapter content; fall back to runtime structuring of raw text. */
export function ManualText({
  text,
  content,
  sourcePdf,
  title,
}: {
  text?: string;
  content?: ChapterContent | null;
  sourcePdf?: string;
  title?: string;
}) {
  const blocks =
    content?.blocks?.length ? content.blocks : formatManualText(text ?? "");
  return <ManualBlocks blocks={blocks} sourcePdf={sourcePdf} title={title} />;
}
