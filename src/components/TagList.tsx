import Link from "next/link";
import { tagPath } from "@/lib/tags";

/** Links to tag pages, as pills; with `counts`, how many icons each has. */
export function TagList({ tags, counts }: { tags: string[]; counts?: Map<string, number> }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((t) => (
        <li key={t}>
          <Link
            href={tagPath(t)}
            prefetch={false}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 font-mono text-sm hover:border-foreground"
          >
            {t}
            {counts && <span className="text-xs text-muted">{counts.get(t)}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
