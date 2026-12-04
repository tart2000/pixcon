import "server-only";
import { sql } from "./db";
import type { Cell, CompositionSize } from "./composition";
import type { StyleId } from "./svg";

/** A saved composition (admin only): its slots in order, null where none is picked yet. */
export type Composition = {
  id: number;
  name: string;
  style: StyleId;
  size: CompositionSize;
  cells: (Cell | null)[];
  created_at: string;
  updated_at: string;
};

export async function listCompositions(): Promise<Composition[]> {
  return (await sql`
    SELECT id, name, style, size, cells, created_at, updated_at FROM compositions ORDER BY updated_at DESC
  `) as Composition[];
}

export async function getComposition(id: number): Promise<Composition | null> {
  const [row] = (await sql`
    SELECT id, name, style, size, cells, created_at, updated_at FROM compositions WHERE id = ${id}
  `) as Composition[];
  return row ?? null;
}
