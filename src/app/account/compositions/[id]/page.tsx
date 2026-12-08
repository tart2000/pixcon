import { notFound } from "next/navigation";
import { currentUser } from "@/lib/viewer";
import { canEditComposition, getComposition } from "@/lib/compositions";
import { listIcons } from "@/lib/db";
import { CompositionEditor } from "@/components/CompositionEditor";

export const metadata = { title: "Composition" };

/** One composition, edited in place by its author (or an admin): slots to fill, reorder and switch variant. */
export default async function CompositionPage({ params }: PageProps<"/account/compositions/[id]">) {
  const user = await currentUser();
  if (!user) return null;
  const id = Number((await params).id);
  const composition = Number.isInteger(id) ? await getComposition(id) : null;
  // Someone else's is a plain 404, unless you're an admin.
  if (!composition || !canEditComposition(user, composition)) notFound();
  // Only public icons: the shop can only print those.
  const icons = (await listIcons("public"))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ name, alts, pixels, pixels_fill }) => ({ name, alts, pixels, fill: pixels_fill }));
  const own = composition.created_by === user.id;

  return (
    <CompositionEditor
      composition={composition}
      icons={icons}
      back={own ? { href: "/account/compositions", label: "Your compositions" } : { href: "/admin/compositions", label: "All compositions" }}
    />
  );
}
