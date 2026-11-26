import { notFound } from "next/navigation";
import { getIconByName, getIconPosition, listAlts } from "@/lib/db";
import { Editor } from "@/components/Editor";
import { currentUser } from "@/lib/viewer";
import { canEditIcon } from "@/lib/status";

export default async function IconPage({ params, searchParams }: PageProps<"/edit/[name]">) {
  // Admins, and whoever requested the icon while it's theirs to draw: anyone else gets a plain 404.
  const user = await currentUser();
  if (!user) notFound();
  const icon = await getIconByName(decodeURIComponent((await params).name));
  if (!icon || !canEditIcon(user, { requestedBy: icon.requested_by, status: icon.status })) notFound();

  const [position, knownAlts] = await Promise.all([getIconPosition(icon.id), listAlts()]);
  const initialVariant = (await searchParams).variant === "fill" ? "fill" : "regular";

  return (
    <Editor
      key={icon.id}
      initialVariant={initialVariant}
      position={position}
      knownAlts={knownAlts}
      isAdmin={user.role === "admin"}
      icon={{ id: icon.id, name: icon.name, alts: icon.alts, pixels: icon.pixels, fill: icon.pixels_fill, status: icon.status }}
    />
  );
}
