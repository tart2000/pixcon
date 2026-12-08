import Link from "next/link";
import { sql, type Icon } from "@/lib/db";
import { currentUser } from "@/lib/viewer";
import { PUBLIC_STATUSES, STATUSES, canEditIcon, isPublic, isStatus, type Status } from "@/lib/status";
import { editUrl, iconUrl } from "@/lib/paths";
import { BLANK } from "@/lib/composition";
import { DEFAULT_STYLE } from "@/lib/svg";
import { IconGlyph } from "@/components/IconGlyph";
import { StatusFilter } from "@/components/StatusFilter";

export const metadata = { title: "Your icons" };

const TABS = [
  { id: "on-their-way", label: "On their way", note: "Requested, being drawn, or waiting for a review." },
  { id: "published", label: "Published", note: "New and validated: in the library and the kit." },
] as const;
type Tab = (typeof TABS)[number]["id"];

/**
 * The icons this account requested or drew, in two tabs: still on their way, and published (new and validated). A
 * status dropdown narrows the open tab; the filter runs in the database, so only those icons are read and sent.
 */
export default async function AccountIconsPage({ searchParams }: PageProps<"/account/icons">) {
  // The layout asks signed-out visitors to sign in; it may render alongside this page, so don't throw here.
  const user = await currentUser();
  if (!user) return null;
  const params = await searchParams;
  const status = typeof params.status === "string" && isStatus(params.status) ? params.status : null;
  const counts = await sql`SELECT status, count(*)::int AS n FROM icons WHERE requested_by = ${user.id} GROUP BY status`;
  const countOf: Partial<Record<Status, number>> = Object.fromEntries(counts.map((c) => [c.status as Status, c.n as number]));
  const total = counts.reduce((a, c) => a + (c.n as number), 0);
  const publishedCount = PUBLIC_STATUSES.reduce((a, s) => a + (countOf[s] ?? 0), 0);
  const tabCount: Record<Tab, number> = { "on-their-way": total - publishedCount, published: publishedCount };
  // A chosen status picks its tab; else the one asked for, else the first that has icons.
  const tab: Tab = status
    ? isPublic(status) ? "published" : "on-their-way"
    : params.tab === "published" || params.tab === "on-their-way"
      ? params.tab
      : tabCount["on-their-way"] ? "on-their-way" : "published";
  const publicOnly = tab === "published";
  const rows = await sql`
    SELECT id, name, pixels, status, requested_by FROM icons
    WHERE requested_by = ${user.id}
      AND (status = ANY(${PUBLIC_STATUSES as unknown as string[]})) = ${publicOnly}
      AND (${status}::text IS NULL OR status = ${status})
    ORDER BY updated_at DESC
  `;
  const icons = rows as Pick<Icon, "id" | "name" | "pixels" | "status" | "requested_by">[];
  const current = TABS.find((t) => t.id === tab)!;
  const tabPath = `/account/icons?tab=${tab}`;

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">Icons</h1>
          <p className="text-sm text-muted">The icons you requested or drew, and where they are.</p>
        </div>
        <div className="flex items-center gap-2">
          {total > 0 && (
            <StatusFilter
              value={status}
              counts={countOf}
              path={tabPath}
              only={STATUSES.map((s) => s.id).filter((s) => isPublic(s) === publicOnly)}
            />
          )}
          <Link href="/manage" className="btn-primary">
            Request an icon
          </Link>
        </div>
      </header>

      {total === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong p-10 text-center text-muted">
          Nothing yet. Request an icon, or draw one yourself: it shows up here.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <nav className="flex gap-1 border-b border-border" aria-label="Icon lists">
            {/* A chosen status belongs to one tab: hide the other. */}
            {TABS.filter((t) => !status || t.id === tab).map((t) => (
              <Link
                key={t.id}
                href={`/account/icons?tab=${t.id}`}
                aria-current={t.id === tab ? "page" : undefined}
                className={`-mb-px flex items-baseline gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                  t.id === tab ? "border-foreground text-foreground" : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {t.label}
                <span className="font-mono text-xs text-muted">{tabCount[t.id]}</span>
              </Link>
            ))}
          </nav>
          <p className="text-sm text-muted">{current.note}</p>
          {icons.length ? (
            <IconGrid icons={icons} viewer={user} />
          ) : (
            <p className="rounded-xl border border-dashed border-border-strong p-10 text-center text-muted">
              {publicOnly ? "None published yet." : "Nothing on its way."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function IconGrid({
  icons,
  viewer,
}: {
  icons: Pick<Icon, "id" | "name" | "pixels" | "status" | "requested_by">[];
  viewer: { id: number; role: string };
}) {
  return (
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
  );
}
