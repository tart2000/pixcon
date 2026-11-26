import { sql } from "@/lib/db";
import { currentUser } from "@/lib/viewer";
import type { Role } from "@/lib/roles";
import { UserRoleSelect } from "@/components/admin/UserRoleSelect";

export const metadata = { title: "Users · Admin" };

type Row = {
  id: number;
  email: string;
  name: string | null;
  image: string | null;
  role: Role;
  created_at: string;
  last_seen_at: string;
  requests: number;
};

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function AdminUsersPage() {
  const [me, rows] = await Promise.all([
    currentUser(),
    sql`
      SELECT u.id, u.email, u.name, u.image, u.role, u.created_at, u.last_seen_at,
        (SELECT count(*) FROM icons WHERE requested_by = u.id)::int AS requests
      FROM users u
      ORDER BY u.last_seen_at DESC
    `,
  ]);
  const users = rows as Row[];
  const counts = { user: 0, contributor: 0, admin: 0 } as Record<Role, number>;
  for (const u of users) counts[u.role]++;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-4xl">Users</h1>
        <p className="text-muted">
          {users.length} account{users.length === 1 ? "" : "s"} · {counts.admin} admin
          {counts.admin === 1 ? "" : "s"} · {counts.contributor} contributor{counts.contributor === 1 ? "" : "s"}
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-background">
        <div className="hidden grid-cols-[1fr_140px_90px_120px_120px] gap-4 bg-foreground px-4 py-2 text-xs text-on-foreground/75 md:grid">
          <span>Account</span>
          <span>Role</span>
          <span>Requests</span>
          <span>Joined</span>
          <span>Last seen</span>
        </div>
        {users.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-muted">No accounts yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {users.map((u) => (
              <li
                key={u.id}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[1fr_140px_90px_120px_120px]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-subtle">
                    {u.image ? (
                      // Google's photo URL: a plain img, no need to route it through next/image.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={u.image} alt="" width={36} height={36} referrerPolicy="no-referrer" className="size-full object-cover" />
                    ) : (
                      <span className="font-display text-sm">{(u.name ?? u.email).slice(0, 1).toUpperCase()}</span>
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {u.name ?? "—"}
                      {u.id === me?.id && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}
                    </p>
                    <p className="truncate font-mono text-xs text-muted">{u.email}</p>
                  </div>
                </div>
                <UserRoleSelect id={u.id} role={u.role} self={u.id === me?.id} />
                <span className="hidden font-mono text-sm md:block">{u.requests}</span>
                <span className="hidden text-sm text-muted md:block">{date.format(new Date(u.created_at))}</span>
                <span className="hidden text-sm text-muted md:block">{date.format(new Date(u.last_seen_at))}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
