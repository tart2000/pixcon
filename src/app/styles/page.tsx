import Link from "next/link";
import { sharedGalleryIcons } from "@/lib/galleryIcons";
import { pageMeta } from "@/lib/meta";
import { STYLE_COPY, stylePath } from "@/lib/stylePages";
import { STYLES } from "@/lib/svg";
import { IconGlyph } from "@/components/IconGlyph";

export const revalidate = 86400;

export const metadata = pageMeta(
  "Icon styles",
  `One 11×11 grid, ${STYLES.length} styles: pixel, liquid, blob, knit, halftone and more. See every Pixicons style up close and in context.`,
  stylePath(),
);

export default async function StylesPage() {
  const byName = new Map((await sharedGalleryIcons()).map((i) => [i.name, i]));
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="rounded-full bg-highlight px-2.5 py-1 font-mono text-xs tracking-[0.2em] text-muted uppercase">
          The styles
        </span>
        <h1 className="font-display text-5xl sm:text-6xl">One grid, {STYLES.length} styles.</h1>
        <p className="max-w-xl text-muted">
          Every icon is drawn once on an 11×11 grid, then rendered in each of these styles. Open one to see it big, on an
          app, a dashboard, a tee and a poster.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STYLES.map((s) => {
          const copy = STYLE_COPY[s.id];
          const icon = byName.get(copy.hero);
          return (
            <li key={s.id}>
              <Link
                href={stylePath(s.id)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-background transition-[translate,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)]"
              >
                <div className="flex aspect-[4/3] items-center justify-center bg-foreground text-accent">
                  {icon && (
                    <IconGlyph
                      pixels={(copy.fill && icon.fill) || icon.pixels}
                      style={s.id}
                      size={140}
                      className="transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3"
                    />
                  )}
                </div>
                <div className="flex flex-col gap-1 p-5">
                  <h2 className="font-display text-3xl">{s.label}</h2>
                  <p className="text-sm text-muted">{copy.tagline}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
