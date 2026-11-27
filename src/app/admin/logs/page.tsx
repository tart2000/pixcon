import Link from "next/link";
import { sql } from "@/lib/db";
import { editUrl } from "@/lib/paths";
import type { IconAction } from "@/lib/iconEvents";

export const metadata = { title: "Logs · Admin" };

/** How many lines a page shows. */
const LIMIT = 300;

type Row = {
  id: number;
  icon_id: number | null;
  icon_name: string;
  action: IconAction;
  detail: Record<string, unknown>;
  created_at: string;
  user_name: string | null;
  icon_exists: boolean;
};

const ACTIONS: Record<IconAction, { label: string; dot: string }> = {
  request: { label: "Requested", dot: "bg-neutral-400" },
  create: { label: "Created", dot: "bg-amber-500" },
  update: { label: "Edited", dot: "bg-sky-500" },
  status: { label: "Status", dot: "bg-violet-500" },
  delete: { label: "Deleted", dot: "bg-red-500" },
  publish: { label: "Published", dot: "bg-emerald-500" },
};

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** The details of a line, in a few words. */
function describe({ action, detail }: Row): string {
  const d = detail as {
    status?: [string, string] | string;
    renamedFrom?: string;
    regular?: boolean;
    fill?: boolean;
    tagsAdded?: string[];
    tagsRemoved?: string[];
    fromRequest?: boolean;
  };
  const parts: string[] = [];
  if (Array.isArray(d.status)) parts.push(`${d.status[0]} → ${d.status[1]}`);
  else if (d.status) parts.push(action === "delete" ? `was ${d.status}` : `as ${d.status}`);
  if (d.fromRequest) parts.push("from a request");
  if (d.renamedFrom) parts.push(`renamed from ${d.renamedFrom}`);
  if (d.regular && d.fill) parts.push("redrawn (regular, fill)");
  else if (d.regular) parts.push("redrawn (regular)");
  else if (d.fill) parts.push("redrawn (fill)");
  if (d.tagsAdded?.length) parts.push(`+ ${d.tagsAdded.join(", ")}`);
  if (d.tagsRemoved?.length) parts.push(`− ${d.tagsRemoved.join(", ")}`);
  return parts.join(" · ");
}

export default async function AdminLogsPage({ searchParams }: PageProps<"/admin/logs">) {
  const { icon } = await searchParams;
  const only = typeof icon === "string" && icon ? icon : null;
  const rows = (await sql`
    SELECT e.id, e.icon_id, e.icon_name, e.action, e.detail, e.created_at, u.name AS user_name,
      EXISTS (SELECT 1 FROM icons i WHERE i.id = e.icon_id) AS icon_exists
    FROM icon_events e LEFT JOIN users u ON u.id = e.user_id
    WHERE ${only}::text IS NULL OR e.icon_name = ${only}
    ORDER BY e.created_at DESC, e.id DESC
    LIMIT ${LIMIT}
  `) as Row[];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-4xl">Logs</h1>
        <p className="text-muted">
          {only ? (
            <>
              History of <span className="font-mono">{only}</span> ·{" "}
              <Link href="/admin/logs" className="underline underline-offset-2">
                all icons
              </Link>
            </>
          ) : (
            `The last ${LIMIT} things that happened to icons: requests, creations, edits, status changes, deletions and publishes.`
          )}
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-background">
        <div className="hidden grid-cols-[120px_110px_minmax(0,180px)_1fr_160px] gap-4 bg-foreground px-4 py-2 text-xs text-on-foreground/75 md:grid">
          <span>When</span>
          <span>What</span>
          <span>Icon</span>
          <span>Details</span>
          <span>Who</span>
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-muted">Nothing logged yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li
                key={r.id}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm md:grid-cols-[120px_110px_minmax(0,180px)_1fr_160px]"
              >
                <span className="text-muted">{when.format(new Date(r.created_at))}</span>
                <span className="flex items-center gap-2">
                  <span className={`size-2 rounded-full ${ACTIONS[r.action]?.dot ?? "bg-neutral-400"}`} />
                  {ACTIONS[r.action]?.label ?? r.action}
                </span>
                <span className="min-w-0 truncate font-mono">
                  {r.icon_exists ? (
                    <Link href={editUrl(r.icon_name)} className="hover:underline">
                      {r.icon_name}
                    </Link>
                  ) : (
                    r.icon_name
                  )}{" "}
                  <Link
                    href={`/admin/logs?icon=${encodeURIComponent(r.icon_name)}`}
                    className="text-xs text-muted hover:text-foreground"
                    title="This icon's history"
                  >
                    ↺
                  </Link>
                </span>
                <span className="min-w-0 truncate text-muted" title={describe(r)}>
                  {describe(r)}
                </span>
                <span className="truncate text-muted">{r.user_name ?? "—"}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
