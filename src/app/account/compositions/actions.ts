"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireUser } from "@/lib/viewer";
import { canEditComposition, getComposition } from "@/lib/compositions";
import { isCompositionSize, type Cell } from "@/lib/composition";
import { isStyle, isVariant } from "@/lib/merch/products";
import { DEFAULT_STYLE } from "@/lib/svg";

/** Start a composition of 6 empty slots, owned by whoever is signed in, and open it. */
export async function createComposition(): Promise<void> {
  const user = await requireUser();
  const [{ id }] = await sql`
    INSERT INTO compositions (style, size, cells, created_by)
    VALUES (${DEFAULT_STYLE}, 6, ${JSON.stringify(Array(6).fill(null))}::jsonb, ${user.id})
    RETURNING id
  `;
  revalidatePath("/account/compositions");
  revalidatePath("/admin/compositions");
  redirect(`/account/compositions/${id}`);
}

/** The composition, if whoever is signed in may change it (its author or an admin). */
async function editable(id: number) {
  const user = await requireUser();
  const composition = await getComposition(id);
  if (!composition || !canEditComposition(user, composition)) throw new Error("Not your composition");
  return { user, composition };
}

export async function saveComposition(
  id: number,
  data: { name: string; style: string; size: number; cells: (Cell | null)[] },
): Promise<void> {
  await editable(id);
  const name = data.name.trim().slice(0, 80) || "Untitled";
  if (!isStyle(data.style) || !isCompositionSize(data.size) || data.cells.length !== data.size) {
    throw new Error("Invalid composition");
  }
  const cells = data.cells.map((c) =>
    c && typeof c.icon === "string" && c.icon && isVariant(c.variant) ? { icon: c.icon, variant: c.variant } : null,
  );
  await sql`
    UPDATE compositions
    SET name = ${name}, style = ${data.style}, size = ${data.size}, cells = ${JSON.stringify(cells)}::jsonb, updated_at = now()
    WHERE id = ${id}
  `;
  revalidatePath("/account/compositions");
  revalidatePath(`/account/compositions/${id}`);
  revalidatePath("/admin/compositions");
}

export async function deleteComposition(id: number): Promise<void> {
  const { user, composition } = await editable(id);
  await sql`DELETE FROM compositions WHERE id = ${id}`;
  revalidatePath("/account/compositions");
  revalidatePath("/admin/compositions");
  // Back to the list it was opened from: an admin deleting someone else's lands on the admin's.
  redirect(composition.created_by === user.id ? "/account/compositions" : "/admin/compositions");
}
