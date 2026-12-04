import { artGrid } from "@/lib/composition";
import { artPaths } from "@/lib/merch/products";
import type { StyleId } from "@/lib/svg";

/** The art's icons placed on their grid, in icon units: goes inside an <svg> or a <g> that sizes it. */
export function ArtPaths({ art, style }: { art: string[]; style: StyleId }) {
  return (
    <>
      {artPaths(art, style).map((p, i) => (
        <path key={i} transform={`translate(${p.x} ${p.y})`} d={p.d} />
      ))}
    </>
  );
}

/** A composition (or one icon) as a standalone SVG, in the text colour. */
export function ArtSvg({ art, style, className }: { art: string[]; style: StyleId; className?: string }) {
  const { width, height } = artGrid(art.length);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} fill="currentColor" className={className} aria-hidden>
      <ArtPaths art={art} style={style} />
    </svg>
  );
}
