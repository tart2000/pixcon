import { notFound } from "next/navigation";
import { getComposition } from "@/lib/compositions";
import { listIcons } from "@/lib/db";
import { CompositionEditor } from "@/components/admin/CompositionEditor";

export const metadata = { title: "Composition · Admin" };

/** One composition, edited in place: slots to fill, reorder and switch between regular and fill. */
export default async function CompositionPage({ params }: PageProps<"/admin/compositions/[id]">) {
  const id = Number((await params).id);
  const composition = Number.isInteger(id) ? await getComposition(id) : null;
  if (!composition) notFound();
  // Only public icons: the shop can only print those.
  const icons = (await listIcons("public"))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ name, alts, pixels, pixels_fill }) => ({ name, alts, pixels, fill: pixels_fill }));

  return <CompositionEditor composition={composition} icons={icons} />;
}
