import Link from "next/link";
import { sql, type Icon } from "@/lib/db";
import { currentUser } from "@/lib/viewer";
import { STATUSES, canEditIcon, isPublic } from "@/lib/status";
import { editUrl, iconUrl } from "@/lib/paths";
import { BLANK } from "@/lib/composition";
import { DEFAULT_STYLE } from "@/lib/svg";
import { IconGlyph } from "@/components/IconGlyph";

export const metadata = { title: "Your icons" };

/** The icons this account requested or drew: still on their way, then published. */
export default async function AccountIconsPage() {
  // The layout asks signed-out visitors to sign in; it may render alongside this page, so don't throw here.
  const user = await currentUser();
  if (!user) return null;
  const icons = (await sql`
    SELECT id, name, pixels, pixels_fill, status, alts, views, downloads, created_at, updated_at, requested_by
    FROM icons WHERE requested_by = ${user.id} ORDER BY updated_at DESC
  `) as Icon[];
  const published = icons.filter((i) => isPublic(i.status));
  const onTheirWay = icons.filter((i) => !isPublic(i.status));

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">Icons</h1>
          <p className="text-sm text-muted">The icons you requested or drew, and where they are.</p>
        </div>
        <Link href="/manage" className="btn-primary">
          Request an icon
        </Link>
      </header>

      {icons.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong p-10 text-center text-muted">
          Nothing yet. Request an icon, or draw one yourself: it shows up here.
        </p>
      ) : (
        <>
          <Section title="On their way" note="Requested, being drawn, or waiting for a review." icons={onTheirWay} viewer={user} />
          <Section title="Published" note="In the library and the kit." icons={published} viewer={user} />
        </>
      )}
    </div>
  );
}

function Section({
  title,
  note,
  icons,
  viewer,
}: {
  title: string;
  note: string;
  icons: Icon[];
  viewer: { id: number; role: string };
}) {
  if (!icons.length) return null;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        <span className="font-mono text-xs text-muted">{icons.length}</span>
        <span className="text-sm text-muted">· {note}</span>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
        {icons.map((icon) => {
          const status = STATUSES.find((s) => s.id === icon.status)!;
          const drawn = icon.pixels !== BLANK;
          // Open it where this account can act on it: the editor while it's theirs, else its public page.
          const href = canEditIcon(viewer, { requestedBy: icon.requested_by, status: icon.status })
            ? editUrl(icon.name)
            : isPublic(icon.status)
              ? iconUrl(icon.name)
              : null;
          const card = (
            <>
              <span className="flex aspect-square items-center justify-center rounded-lg bg-subtle">
                {drawn ? (
                  <IconGlyph pixels={icon.pixels} style={DEFAULT_STYLE} size={56} />
                ) : (
                  <span className="size-14 rounded-md border-2 border-dashed border-border-strong" aria-label="Not drawn yet" />
                )}
              </span>
              <span className="truncate font-mono text-xs">{icon.name}</span>
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <span className={`size-2 rounded-full ${status.dot}`} />
                {status.label}
              </span>
            </>
          );
          const className = "flex flex-col gap-2 rounded-xl border border-border bg-background p-3";
          return (
            <li key={icon.id}>
              {href ? (
                <Link href={href} className={`${className} transition-colors hover:border-foreground`}>
                  {card}
                </Link>
              ) : (
                <div className={className}>{card}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
