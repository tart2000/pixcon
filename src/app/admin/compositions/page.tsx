import Link from "next/link";
import { listCompositions } from "@/lib/compositions";
import { getPublicIconsByNames } from "@/lib/db";
import { STYLES } from "@/lib/svg";
import { ArtSvg } from "@/components/ArtSvg";
import { createComposition } from "./actions";

export const metadata = { title: "Compositions · Admin" };

/** Series of icons to print together on a product: one card each, newest edits first. */
export default async function CompositionsPage() {
  const compositions = await listCompositions();
  const icons = await getPublicIconsByNames([
    ...new Set(compositions.flatMap((c) => c.cells.flatMap((cell) => (cell ? [cell.icon] : [])))),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">Compositions</h1>
          <p className="text-sm text-muted">Series of 3 to 12 icons in one style, to print together on a T-shirt, a mug or a sticker.</p>
        </div>
        <form action={createComposition}>
          <button className="btn-primary">New composition</button>
        </form>
      </header>

      {compositions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong p-10 text-center text-muted">No composition yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {compositions.map((c) => {
            // Empty slots and icons no longer public are drawn blank.
            const art = c.cells.map((cell) => {
              const icon = cell && icons.get(cell.icon);
              return (icon && (cell.variant === "fill" ? icon.pixels_fill : icon.pixels)) || "0".repeat(121);
            });
            const filled = c.cells.filter(Boolean).length;
            return (
              <li key={c.id}>
                <Link
                  href={`/admin/compositions/${c.id}`}
                  className="group flex flex-col gap-3 rounded-xl border border-border bg-background p-4 transition-[border-color,box-shadow,translate] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-foreground hover:shadow-[6px_6px_0_0_var(--accent)]"
                >
                  <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-subtle p-6">
                    <ArtSvg art={art} style={c.style} className="max-h-full w-full" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-semibold">{c.name}</span>
                    <span className="shrink-0 font-mono text-xs text-muted">
                      {filled < c.size ? `${filled}/${c.size}` : c.size} icons · {STYLES.find((s) => s.id === c.style)?.label}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
