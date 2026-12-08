"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { STATUSES, type Status } from "@/lib/status";

/**
 * Status dropdown for a list filtered on the server: picking one reloads the page with ?status=…, so only those rows
 * are read and sent. Each option shows its count; statuses with none are disabled.
 */
export function StatusFilter({ value, counts, path }: { value: Status | null; counts: Partial<Record<Status, number>>; path: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const total = Object.values(counts).reduce((a, n) => a + (n ?? 0), 0);

  return (
    <select
      aria-label="Filter by status"
      autoComplete="off"
      value={value ?? ""}
      disabled={pending}
      onChange={(e) => startTransition(() => router.push(e.target.value ? `${path}?status=${e.target.value}` : path))}
      className="h-9 w-fit rounded-md border border-border bg-background px-2 text-sm outline-none hover:border-border-strong focus:ring-2 focus:ring-foreground/10 disabled:opacity-60"
    >
      <option value="">All statuses ({total})</option>
      {STATUSES.map((s) => (
        <option key={s.id} value={s.id} disabled={!counts[s.id]}>
          {s.label} ({counts[s.id] ?? 0})
        </option>
      ))}
    </select>
  );
}
