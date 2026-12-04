"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/viewer";
import { isCompositionSize, type Cell } from "@/lib/composition";
import { isStyle, isVariant } from "@/lib/merch/products";
import { DEFAULT_STYLE } from "@/lib/svg";

/** Start a composition of 6 empty slots and open it. */
export async function createComposition(): Promise<void> {
  const admin = await requireAdmin();
  const [{ id }] = await sql`
    INSERT INTO compositions (style, size, cells, created_by)
    VALUES (${DEFAULT_STYLE}, 6, ${JSON.stringify(Array(6).fill(null))}::jsonb, ${admin.id})
    RETURNING id
  `;
  revalidatePath("/admin/compositions");
  redirect(`/admin/compositions/${id}`);
}

export async function saveComposition(
  id: number,
  data: { name: string; style: string; size: number; cells: (Cell | null)[] },
): Promise<void> {
  await requireAdmin();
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
  revalidatePath("/admin/compositions");
  revalidatePath(`/admin/compositions/${id}`);
}

export async function deleteComposition(id: number): Promise<void> {
  await requireAdmin();
  await sql`DELETE FROM compositions WHERE id = ${id}`;
  revalidatePath("/admin/compositions");
  redirect("/admin/compositions");
}
