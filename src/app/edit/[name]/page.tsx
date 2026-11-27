import { notFound } from "next/navigation";
import { getIconByName, getIconPosition, listAlts } from "@/lib/db";
import { Editor } from "@/components/Editor";
import { currentUser } from "@/lib/viewer";
import { canDeleteIcon, canEditIcon } from "@/lib/status";

export default async function IconPage({ params, searchParams }: PageProps<"/edit/[name]">) {
  // Admins, contributors on icons still being drawn, and whoever requested the icon while it's theirs: anyone else
  // gets a plain 404.
  const user = await currentUser();
  if (!user) notFound();
  const icon = await getIconByName(decodeURIComponent((await params).name));
  const rights = icon && { requestedBy: icon.requested_by, status: icon.status };
  if (!icon || !rights || !canEditIcon(user, rights)) notFound();

  const [position, knownAlts] = await Promise.all([getIconPosition(icon.id), listAlts()]);
  const initialVariant = (await searchParams).variant === "fill" ? "fill" : "regular";

  return (
    <Editor
      key={icon.id}
      initialVariant={initialVariant}
      position={position}
      knownAlts={knownAlts}
      isAdmin={user.role === "admin"}
      canDelete={canDeleteIcon(user, rights)}
      icon={{ id: icon.id, name: icon.name, alts: icon.alts, pixels: icon.pixels, fill: icon.pixels_fill, status: icon.status }}
    />
  );
}
