"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** A section sidebar (admin, account): one link per section, the current one highlighted; a row on phones. */
export function SideNav({ sections }: { sections: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {sections.map((s) => {
        const active = pathname.startsWith(s.href);
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-md px-3 py-2 text-sm transition-colors ${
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
