import "server-only";
import { sql, getPublicIconsByNames } from "./db";
import { BLANK, type Cell, type CompositionSize } from "./composition";
import type { StyleId } from "./svg";

/** A saved composition: its slots in order, null where none is picked yet. Every signed-in account can make some. */
export type Composition = {
  id: number;
  name: string;
  style: StyleId;
  size: CompositionSize;
  cells: (Cell | null)[];
  created_by: number | null;
  created_at: string;
  updated_at: string;
};

/** In a list: plus who made it. */
export type ListedComposition = Composition & { author: string | null };

/** Compositions, newest edits first: everyone's (the admin list), or one account's. */
export async function listCompositions(userId?: number): Promise<ListedComposition[]> {
  return (await sql`
    SELECT c.id, c.name, c.style, c.size, c.cells, c.created_by, c.created_at, c.updated_at,
      coalesce(u.name, u.email) AS author
    FROM compositions c LEFT JOIN users u ON u.id = c.created_by
    WHERE ${userId ?? null}::int IS NULL OR c.created_by = ${userId ?? null}
    ORDER BY c.updated_at DESC
  `) as ListedComposition[];
}

export async function getComposition(id: number): Promise<Composition | null> {
  const [row] = (await sql`
    SELECT id, name, style, size, cells, created_by, created_at, updated_at FROM compositions WHERE id = ${id}
  `) as Composition[];
  return row ?? null;
}

/** Who may open, change or delete a composition: its author, and admins. */
export const canEditComposition = (viewer: { id: number; role: string } | null, c: Pick<Composition, "created_by">) =>
  !!viewer && (viewer.role === "admin" || c.created_by === viewer.id);

/**
 * Each composition's art, ready to draw: its icons' pixels in order. Empty slots, and icons that are no longer public,
 * are drawn blank.
 */
export async function compositionArt(compositions: Composition[]): Promise<Map<number, string[]>> {
  const icons = await getPublicIconsByNames([
    ...new Set(compositions.flatMap((c) => c.cells.flatMap((cell) => (cell ? [cell.icon] : [])))),
  ]);
  return new Map(
    compositions.map((c) => [
      c.id,
      c.cells.map((cell) => {
        const icon = cell && icons.get(cell.icon);
        return (icon && (cell.variant === "fill" ? icon.pixels_fill : icon.pixels)) || BLANK;
      }),
    ]),
  );
}
