"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { ROLES, type Role } from "@/lib/roles";
import { requireAdmin } from "@/lib/viewer";

/** Change an account's role. Admins can't demote themselves, so the site always keeps one. */
export async function setUserRole(id: number, role: Role): Promise<void> {
  const admin = await requireAdmin();
  if (!ROLES.includes(role)) throw new Error("Invalid role");
  if (id === admin.id && role !== "admin") throw new Error("You can’t remove your own admin role");
  await sql`UPDATE users SET role = ${role} WHERE id = ${id}`;
  revalidatePath("/admin/users");
}
