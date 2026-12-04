import type { Variant } from "./pixels";

/**
 * Compositions: several icons in one style, laid out as a grid, printed together on a product. A single icon is a
 * composition of one, so the shop, the print files and the previews all draw "art": the icons' pixels, in order.
 */

/** How many icons a composition can hold. */
export const COMPOSITION_SIZES = [3, 4, 6, 9, 12] as const;
export type CompositionSize = (typeof COMPOSITION_SIZES)[number];
export const isCompositionSize = (n: number): n is CompositionSize => (COMPOSITION_SIZES as readonly number[]).includes(n);

/** One slot of a composition: an icon, by name, in one of its variants. */
export type Cell = { icon: string; variant: Variant };
/** A slot can be left empty on purpose: it prints as a gap. */
export type Slot = Cell | null;

/** Pixels of an empty slot. */
export const BLANK = "0".repeat(121);

/** Columns for each number of icons: a row of 3, then grids no taller than wide. */
const COLUMNS: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 2, 6: 3, 9: 3, 12: 4 };

/** Room between two icons, in icon units (an icon is 110 wide). */
export const ART_GAP = 22;

/** The grid `n` icons make, and its size in icon units. */
export function artGrid(n: number) {
  const cols = COLUMNS[n] ?? Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  return { cols, rows, width: cols * 110 + (cols - 1) * ART_GAP, height: rows * 110 + (rows - 1) * ART_GAP };
}

/** Top-left corner of the `i`th icon, in icon units. */
export const cellOrigin = (i: number, cols: number) => ({
  x: (i % cols) * (110 + ART_GAP),
  y: Math.floor(i / cols) * (110 + ART_GAP),
});

/** A composition in a link or a Stripe metadata value: "heart,cat.fill,,star" (an empty slot is left blank). */
export const encodeCells = (cells: Slot[]) =>
  cells.map((c) => (!c ? "" : c.variant === "fill" ? `${c.icon}.fill` : c.icon)).join(",");

/** Reads `encodeCells`; null unless it's at most 12 slots with at least one icon. */
export function decodeCells(value: string | null | undefined): Slot[] | null {
  if (!value) return null;
  const cells = value.split(",").map((part): Slot => {
    if (!part) return null;
    const fill = part.endsWith(".fill");
    return { icon: fill ? part.slice(0, -5) : part, variant: fill ? "fill" : "regular" };
  });
  return cells.length <= 12 && cells.some((c) => c && c.icon) ? cells : null;
}

/** The icons a composition actually holds, without its empty slots. */
export const filledCells = (cells: Slot[]) => cells.filter((c): c is Cell => !!c && !!c.icon);
