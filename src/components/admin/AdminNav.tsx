"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Sections of the back office. */
const SECTIONS = [
  { href: "/admin/users", label: "Users" },
  { href: "/admin/logs", label: "Logs" },
  { href: "/admin/compositions", label: "Compositions" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 md:flex-col">
      {SECTIONS.map((s) => {
        const active = pathname.startsWith(s.href);
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-3 py-2 text-sm transition-colors ${
              active ? "bg-foreground text-on-foreground" : "text-muted hover:bg-subtle hover:text-foreground"
            }`}
          >
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}
