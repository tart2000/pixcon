import { notFound } from "next/navigation";
import { getIconByName, getIconPosition, listAlts } from "@/lib/db";
import { Editor } from "@/components/Editor";
import { currentUser } from "@/lib/viewer";

export default async function IconPage({ params, searchParams }: PageProps<"/edit/[name]">) {
  // Admins only: anyone else gets a plain 404.
  if ((await currentUser())?.role !== "admin") notFound();
  const icon = await getIconByName(decodeURIComponent((await params).name));
  if (!icon) notFound();

  const [position, knownAlts] = await Promise.all([getIconPosition(icon.id), listAlts()]);
  const initialVariant = (await searchParams).variant === "fill" ? "fill" : "regular";

  return (
    <Editor
      key={icon.id}
      initialVariant={initialVariant}
      position={position}
      knownAlts={knownAlts}
      icon={{ id: icon.id, name: icon.name, alts: icon.alts, pixels: icon.pixels, fill: icon.pixels_fill, status: icon.status }}
    />
  );
}
