import { SectionView } from "@/components/section-view";
import { readFile } from "node:fs/promises";
import path from "node:path";

interface ManualNode {
  id: string;
  title: string;
  path: string;
  children: ManualNode[];
}

function collectPaths(nodes: ManualNode[], out: string[] = []): string[] {
  for (const n of nodes) {
    out.push(n.path);
    if (n.children?.length) collectPaths(n.children, out);
  }
  return out;
}

export async function generateStaticParams() {
  try {
    const raw = await readFile(
      path.join(process.cwd(), "public/content/manual.json"),
      "utf8",
    );
    const tree = JSON.parse(raw) as ManualNode[];
    const paths = collectPaths(tree);
    return [
      { slug: undefined },
      ...paths.map((p) => ({ slug: p.split("/") })),
    ];
  } catch {
    // Ingest not run yet — still export the bare /section route.
    return [{ slug: undefined }];
  }
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const sectionPath = (slug ?? []).join("/");
  return <SectionView path={sectionPath} />;
}
