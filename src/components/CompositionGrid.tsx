import Link from "next/link";
import type { ListedComposition } from "@/lib/compositions";
import { STYLES } from "@/lib/svg";
import { ArtSvg } from "./ArtSvg";

/** Composition cards, each opening its editor; `showAuthor` for the admin's list of everyone's. */
export function CompositionGrid({
  compositions,
  art,
  showAuthor = false,
}: {
  compositions: ListedComposition[];
  art: Map<number, string[]>;
  showAuthor?: boolean;
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {compositions.map((c) => {
        const filled = c.cells.filter(Boolean).length;
        return (
          <li key={c.id}>
            <Link
              href={`/account/compositions/${c.id}`}
              className="group flex flex-col gap-3 rounded-xl border border-border bg-background p-4 transition-[border-color,box-shadow,translate] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-foreground hover:shadow-[6px_6px_0_0_var(--accent)]"
            >
              <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-subtle p-6">
                <ArtSvg art={art.get(c.id) ?? []} style={c.style} className="max-h-full w-full" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{c.name}</span>
                <span className="shrink-0 font-mono text-xs text-muted">
                  {filled < c.size ? `${filled}/${c.size}` : c.size} icons · {STYLES.find((s) => s.id === c.style)?.label}
                </span>
              </div>
              {showAuthor && <span className="-mt-2 truncate text-xs text-muted">by {c.author ?? "a deleted account"}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
