import type { StyleId } from "@/lib/svg";
import { artGrid } from "@/lib/composition";
import { fromPrice, printLayout, type Product, type ProductColor } from "@/lib/merch/products";
import { IconGlyph } from "../IconGlyph";
import { ArtPaths } from "../ArtSvg";

const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

/** `art`: the pixels of the icon, or of each icon of a composition, in order. */
type Design = { product: Product; color: ProductColor; art: string[]; style: StyleId; ink: string };
type Art = Omit<Design, "color">;

/** A product with its design on it, the way it looks in the shop. */
export function ProductPreview({ product, color, art, style, ink }: Design) {
  if (product.slug === "mug") return <MugPreview product={product} art={art} style={style} ink={ink} />;
  if (product.slug === "sticker") return <StickerPreview product={product} art={art} style={style} ink={ink} />;
  return <ShirtPreview product={product} color={color} art={art} style={style} ink={ink} />;
}

/** Class of a product tab; it inverts when active, or on hover inside a `group`. */
export const productTabClass = (active: boolean) =>
  `flex flex-col items-center gap-2 rounded-xl border-2 px-2 py-3 text-center whitespace-nowrap sm:flex-row sm:gap-3 sm:px-4 sm:text-left transition-colors ${
    active ? "border-foreground bg-foreground text-on-foreground" : "border-border bg-background hover:border-border-strong"
  }`;

/** A product tab's content: the product's own icon, its name and its lowest price. */
export function ProductTabLabel({
  product,
  pixels,
  style,
  active = false,
}: {
  product: Product;
  pixels: string | undefined;
  style: StyleId;
  active?: boolean;
}) {
  return (
    <>
      {pixels && <IconGlyph pixels={pixels} style={style} size={40} className="shrink-0" />}
      <span className="flex flex-col items-center sm:items-start">
        <span className="font-display text-xl leading-none sm:text-2xl">{product.name}</span>
        <span className={`text-xs ${active ? "text-on-foreground/70" : "text-muted group-hover:text-on-foreground/70"}`}>
          from {euros.format(fromPrice(product))}
        </span>
      </span>
    </>
  );
}

/**
 * The sticker on its own, without its backing sheet: the icon on its white rounded square (what we
 * print), kiss-cut by Printful with a white border around it.
 */
function StickerPreview({ product, art, style, ink }: Art) {
  const grid = artGrid(art.length);
  // In art units (the art spans the 2.5″, a single icon 110 of them): our backing plus Printful's ⅛″ border.
  const pad = (((product.design.backing ?? 0) + 5.5) * grid.width) / 110;
  const [w, h] = [grid.width + 2 * pad, grid.height + 2 * pad];
  return (
    <div className="flex aspect-square items-center justify-center rounded-xl border border-border bg-subtle p-[12%]">
      {/* Visible overflow: the shadow reaches past the sticker. */}
      <svg viewBox={`${-pad} ${-pad} ${w} ${h}`} className="size-full overflow-visible" aria-hidden>
        <rect
          x={-pad}
          y={-pad}
          width={w}
          height={h}
          rx={pad * 1.6}
          fill="#ffffff"
          style={{ filter: "drop-shadow(0 2px 5px rgb(0 0 0 / 0.16))" }}
        />
        <g fill={ink}>
          <ArtPaths art={art} style={style} />
        </g>
      </svg>
    </div>
  );
}

/**
 * Printful's photo of the blank mug (handle on the left) with the icon of the side facing us. It's
 * multiplied in, so it takes the enamel's shading.
 */
function MugPreview({ product, art, style, ink }: Art) {
  const photo = product.catalog.photo;
  const face = product.photoFace;
  if (!photo || !face) return null;
  const side = product.design.width * face.inch;
  const grid = artGrid(art.length);
  const scale = side / grid.width;
  // Like the print file: a composition shorter than wide sits in the middle of the icon's square.
  const iconTop =
    face.y - (product.catalog.printArea.height / 2 - product.design.top) * face.inch + (side - grid.height * scale) / 2;
  return (
    // The photo is 1000 px square: zoom in a little on the mug.
    <svg viewBox="70 120 860 860" className="aspect-square w-full rounded-xl border border-border bg-[#f3f3f3]" aria-hidden>
      <image href={photo} width={1000} height={1000} />
      <svg
        x={face.x - side / 2}
        y={iconTop}
        width={side}
        height={grid.height * scale}
        viewBox={`0 0 ${grid.width} ${grid.height}`}
        fill={ink}
        style={{ mixBlendMode: "multiply" }}
      >
        <ArtPaths art={art} style={style} />
      </svg>
    </svg>
  );
}

/**
 * The product photo, the way Printful builds its mockups: the shirt colour underneath, the design on
 * the print area, then the photo's shading on top (it's mostly transparent where the fabric is).
 */
function ShirtPreview({ product, color, art, style, ink }: Design) {
  const { template } = product.catalog;
  const { width, height, xs, y, scale } = printLayout(product, art.length);
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <div
      className="relative aspect-square overflow-hidden rounded-xl border border-border transition-colors"
      style={{ background: color.hex }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="absolute"
        style={{
          left: pct(template.area.left, template.width),
          top: pct(template.area.top, template.height),
          width: pct(template.area.width, template.width),
          height: pct(template.area.height, template.height),
        }}
        aria-hidden
      >
        {xs.map((x) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${scale})`} fill={ink}>
            <ArtPaths art={art} style={style} />
          </g>
        ))}
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element -- a static overlay, sized by its box. */}
      <img src={template.image ?? undefined} alt="" className="pointer-events-none absolute inset-0 size-full" />
    </div>
  );
}
