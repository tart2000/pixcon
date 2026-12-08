"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { STATUSES, type Status } from "@/lib/status";

/**
 * Status dropdown for a list filtered on the server: picking one reloads the page with ?status=…, so only those rows
 * are read and sent. Each option shows its count; statuses with none are disabled.
 */
export function StatusFilter({
  value,
  counts,
  path,
  only,
}: {
  value: Status | null;
  counts: Partial<Record<Status, number>>;
  /** May already carry a query; ?status= is appended to it. */
  path: string;
  /** Offer only these statuses (default: all). */
  only?: Status[];
}) {
  const router = useRouter();
  const sep = path.includes("?") ? "&" : "?";
  const [pending, startTransition] = useTransition();
  const offered = STATUSES.filter((s) => !only || only.includes(s.id));
  const total = offered.reduce((a, s) => a + (counts[s.id] ?? 0), 0);

  return (
    <select
      aria-label="Filter by status"
      autoComplete="off"
      value={value ?? ""}
      disabled={pending}
      onChange={(e) => startTransition(() => router.push(e.target.value ? `${path}${sep}status=${e.target.value}` : path))}
      className="h-9 w-fit rounded-md border border-border bg-background px-2 text-sm outline-none hover:border-border-strong focus:ring-2 focus:ring-foreground/10 disabled:opacity-60"
    >
      <option value="">All statuses ({total})</option>
      {offered.map((s) => (
        <option key={s.id} value={s.id} disabled={!counts[s.id]}>
          {s.label} ({counts[s.id] ?? 0})
        </option>
      ))}
    </select>
  );
}
