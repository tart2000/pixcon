import { notFound } from "next/navigation";
import { currentUser } from "@/lib/viewer";
import { AdminNav } from "@/components/admin/AdminNav";

// Back office: admins only, and kept out of search engines.
export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  // Anyone else gets a plain 404, like the editor.
  if ((await currentUser())?.role !== "admin") notFound();

  return (
    <div className="flex flex-col gap-6 md:flex-row md:gap-10">
      <aside className="md:w-48 md:shrink-0">
        <p className="mb-3 font-display text-3xl">Admin</p>
        <AdminNav />
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
