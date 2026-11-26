"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signIn, signOut } from "next-auth/react";
import { useViewer } from "./AuthProvider";
import { MobileMenu } from "./MobileMenu";

type NavLink = { href: string; label: string };

/** Right side of the header: the main action for this account, the account menu, and the burger on phones. */
export function HeaderActions({ links }: { links: NavLink[] }) {
  const { user, isAdmin, loading } = useViewer();
  const nav = isAdmin
    ? [...links, { href: "/manage", label: "Manage" }, { href: "/admin", label: "Admin" }]
    : links;
  const cta = isAdmin ? { href: "/new", label: "New icon" } : { href: "/manage", label: "Request an icon" };

  return (
    <>
      {isAdmin &&
        [
          { href: "/manage", label: "Manage" },
          { href: "/admin", label: "Admin" },
        ].map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="hidden rounded-md px-3 py-1.5 text-sm text-muted transition-colors hover:text-foreground sm:block"
          >
            {l.label}
          </Link>
        ))}
      {/* On phones it moves into the burger menu. */}
      <Link href={cta.href} className="btn-primary ml-2 hidden h-8 px-3 whitespace-nowrap sm:inline-flex">
        {cta.label}
      </Link>
      {/* Nothing until the session is known, so the button doesn't flash "Sign in" for signed-in people. */}
      <div className="hidden sm:block">{!loading && (user ? <AccountMenu user={user} /> : <SignInButton />)}</div>
      <MobileMenu links={nav} cta={cta} account={loading ? undefined : user} />
    </>
  );
}

export function SignInButton({ className = "btn ml-1 h-8 px-3" }: { className?: string }) {
  return (
    <button className={className} onClick={() => signIn("google")}>
      Sign in
    </button>
  );
}

/** The signed-in account's avatar, opening a small menu: who you are, your requests, sign out. */
function AccountMenu({ user }: { user: { name?: string | null; email?: string | null; image?: string | null } }) {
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
    <div ref={ref} className="relative ml-2">
      <button
        className="flex size-8 items-center justify-center overflow-hidden rounded-full border border-border bg-subtle"
        aria-label="Account"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar user={user} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 z-30 mt-2 flex w-60 flex-col rounded-lg border border-border bg-background p-1 shadow-lg"
        >
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium">{user.name ?? "Signed in"}</p>
            {user.email && <p className="truncate text-xs text-muted">{user.email}</p>}
          </div>
          <div className="my-1 h-px bg-border" />
          <Link
            role="menuitem"
            href="/manage?mine=1"
            onClick={() => setOpen(false)}
            className="flex h-8 items-center rounded-md px-2.5 text-sm text-muted transition-colors hover:bg-subtle hover:text-foreground"
          >
            My requests
          </Link>
          <button
            role="menuitem"
            onClick={() => signOut()}
            className="flex h-8 items-center rounded-md px-2.5 text-left text-sm text-muted transition-colors hover:bg-subtle hover:text-foreground"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function Avatar({ user, size = 32 }: { user: { name?: string | null; image?: string | null }; size?: number }) {
  if (user.image)
    // Google's photo URL: a plain img, no need to route it through next/image.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.image} alt="" width={size} height={size} referrerPolicy="no-referrer" className="size-full object-cover" />;
  return <span className="font-display text-sm">{(user.name ?? "?").slice(0, 1).toUpperCase()}</span>;
}
