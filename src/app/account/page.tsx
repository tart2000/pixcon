import { redirect } from "next/navigation";

/** The account opens on its first section. */
export default function AccountPage() {
  redirect("/account/icons");
}
