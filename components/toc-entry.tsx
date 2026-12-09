import Link from "next/link";
import { cn } from "@/lib/utils";

/** Classic owner's-manual TOC row: title …… page */
export function TocEntry({
  href,
  title,
  page,
  depth = 0,
  chapter = false,
}: {
  href: string;
  title: string;
  page: number;
  depth?: number;
  chapter?: boolean;
}) {
  if (chapter) {
    return (
      <li
        className={cn(
          "mt-4 list-none first:mt-0",
          depth > 0 && "mt-3",
        )}
      >
        <Link
          href={href}
          className="tap-target block py-1 text-[15px] font-bold tracking-wide text-foreground hover:text-accent"
          style={{ paddingLeft: depth * 12 }}
        >
          {title}
        </Link>
      </li>
    );
  }

  return (
    <li className="list-none">
      <Link
        href={href}
        className="tap-target group flex items-baseline gap-1 py-1.5 text-[14px] leading-snug text-foreground/90 hover:text-accent"
        style={{ paddingLeft: 8 + depth * 14 }}
      >
        <span className="min-w-0 shrink">{title}</span>
        <span
          className="mx-1 min-w-[1.5rem] flex-1 border-b border-dotted border-muted/50 translate-y-[-0.35em]"
          aria-hidden
        />
        <span className="shrink-0 font-mono text-[13px] tabular-nums text-muted group-hover:text-accent">
          {page}
        </span>
      </Link>
    </li>
  );
}
