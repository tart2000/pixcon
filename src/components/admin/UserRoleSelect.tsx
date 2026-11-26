"use client";

import { useState, useTransition } from "react";
import { setUserRole } from "@/app/admin/actions";
import { ROLES, type Role } from "@/lib/roles";

/** Role picker for one account; the change is saved at once. */
export function UserRoleSelect({ id, role, self }: { id: number; role: Role; self: boolean }) {
  const [value, setValue] = useState(role);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const change = (next: Role) => {
    const before = value;
    setValue(next);
    setError(null);
    startTransition(async () => {
      try {
        await setUserRole(id, next);
      } catch (e) {
        setValue(before);
        setError(e instanceof Error ? e.message : "Couldn’t change the role");
      }
    });
  };

  return (
    <div className="flex flex-col gap-1">
      <select
        aria-label="Role"
        autoComplete="off"
        value={value}
        // Your own role stays admin: there must always be one.
        disabled={pending || self}
        title={self ? "You can’t change your own role" : undefined}
        onChange={(e) => change(e.target.value as Role)}
        className="h-8 w-fit rounded-md border border-border bg-background px-2 text-sm capitalize outline-none hover:border-border-strong focus:ring-2 focus:ring-foreground/10 disabled:opacity-60"
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
