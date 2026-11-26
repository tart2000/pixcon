import { redirect } from "next/navigation";

// Nothing on its own yet: start on the first section.
export default function AdminPage() {
  redirect("/admin/users");
}
