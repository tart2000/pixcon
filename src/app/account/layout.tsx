import { currentUser } from "@/lib/viewer";
import { sql } from "@/lib/db";
import { SideNav } from "@/components/SideNav";
import { SignInButton } from "@/components/HeaderActions";

// Personal pages: kept out of search engines.
export const metadata = { title: "Account", robots: { index: false, follow: false } };

const SECTIONS = [
  { href: "/account/icons", label: "Icons" },
  { href: "/account/compositions", label: "Compositions" },
  { href: "/account/orders", label: "Orders" },
];

/** The signed-in account's own space: a sidebar with who you are and your sections, the section beside it. */
export default async function AccountLayout({ children }: LayoutProps<"/account">) {
  const user = await currentUser();
  if (!user)
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <h1 className="font-display text-4xl">Your account</h1>
        <p className="text-muted">Sign in to see your icons, your compositions and your orders.</p>
        <SignInButton className="btn-primary" />
      </div>
    );

  const [me] = await sql`SELECT name, image FROM users WHERE id = ${user.id}`;
  return (
    <div className="flex flex-col gap-6 md:flex-row md:gap-10">
      <aside className="flex flex-col gap-4 md:w-52 md:shrink-0">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-subtle">
            {me?.image ? (
              // Google's photo URL: a plain img, as in the header.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.image} alt="" width={40} height={40} referrerPolicy="no-referrer" className="size-full object-cover" />
            ) : (
              <span className="font-display">{((me?.name as string | null) ?? user.email).slice(0, 1).toUpperCase()}</span>
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{(me?.name as string | null) ?? "Your account"}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
        </div>
        <SideNav sections={SECTIONS} />
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
