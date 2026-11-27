"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState } from "react";

const CloseMenu = createContext<() => void>(() => {});

/** "⋯" button opening a small dropdown; closes on outside click, Escape or selection. `small` fits table rows. */
export function Menu({
  label,
  disabled,
  small,
  children,
}: {
  label: string;
  disabled?: boolean;
  small?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        className={`btn px-0 ${small ? "h-8 w-8" : "w-9"}`}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="5" cy="12" r="1.75" />
          <circle cx="12" cy="12" r="1.75" />
          <circle cx="19" cy="12" r="1.75" />
        </svg>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 z-20 mt-1 flex min-w-44 flex-col rounded-lg border border-border bg-background p-1 shadow-lg"
        >
          <CloseMenu.Provider value={() => setOpen(false)}>{children}</CloseMenu.Provider>
        </div>
      )}
    </div>
  );
}

const itemClass = (danger?: boolean) =>
  `flex h-8 items-center gap-2 rounded-md px-2 text-left text-sm transition-colors hover:bg-subtle disabled:pointer-events-none disabled:opacity-40 ${
    danger ? "text-red-600 dark:text-red-400" : ""
  }`;

/** A menu entry that goes to another page. */
export function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  const close = useContext(CloseMenu);
  return (
    <Link role="menuitem" href={href} onClick={close} className={itemClass()}>
      {children}
    </Link>
  );
}

export function MenuItem({
  onSelect,
  disabled,
  danger,
  children,
}: {
  onSelect: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  const close = useContext(CloseMenu);
  return (
    <button
      role="menuitem"
      disabled={disabled}
      onClick={() => {
        close();
        onSelect();
      }}
      className={itemClass(danger)}
    >
      {children}
    </button>
  );
}
