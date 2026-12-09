import { formatManualText, type ManualBlock } from "@/lib/format-manual-text";

function BlockView({ block }: { block: ManualBlock }) {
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
    case "note":
      return (
        <aside className="mt-4 rounded-lg border border-accent/50 bg-accent/10 px-3 py-3">
          <p className="text-xs font-bold tracking-[0.12em] text-accent uppercase">Note</p>
          <p className="mt-1 text-[15px] leading-relaxed text-foreground">{block.text}</p>
        </aside>
      );
    case "list":
      return (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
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
    case "caption":
      return <p className="mt-2 text-center text-xs text-muted italic">{block.text}</p>;
    case "paragraph":
    default:
      return (
        <p className="mt-3 text-[15px] leading-[1.65] text-foreground/95 first:mt-0">
          {block.text}
        </p>
      );
  }
}

export function ManualText({ text }: { text: string }) {
  const blocks = formatManualText(text);
  if (!blocks.length) {
    return <p className="text-muted">No extracted text for this node.</p>;
  }
  return (
    <div className="manual-prose max-w-prose">
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </div>
  );
}
