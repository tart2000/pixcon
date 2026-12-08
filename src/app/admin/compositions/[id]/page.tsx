import { permanentRedirect } from "next/navigation";

/** Compositions moved to the account area, where admins can open anyone's. */
export default async function OldCompositionPage({ params }: PageProps<"/admin/compositions/[id]">) {
  permanentRedirect(`/account/compositions/${(await params).id}`);
}
