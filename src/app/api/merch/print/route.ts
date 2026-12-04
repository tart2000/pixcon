import { Resvg } from "@resvg/resvg-js";
import { getPublicIconsByNames } from "@/lib/db";
import { BLANK, decodeCells, filledCells, type Slot } from "@/lib/composition";
import { findProduct, findProductInk, isStyle, isVariant, printSvg } from "@/lib/merch/products";

/**
 * Print file of a design, as Printful expects it: a transparent PNG covering the whole print area.
 * One icon:      GET /api/merch/print?product=tshirt&icon=heart&variant=regular&style=pixel&ink=e5484d
 * A composition: GET /api/merch/print?product=tshirt&icons=heart,cat.fill,star&style=pixel&ink=e5484d
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const product = findProduct(params.get("product"));
  const ink = product && findProductInk(product, `#${params.get("ink")}`);
  const style = params.get("style");
  const variant = params.get("variant");
  const name = params.get("icon");
  const cells: Slot[] | null = params.has("icons")
    ? decodeCells(params.get("icons"))
    : name && isVariant(variant)
      ? [{ icon: name, variant }]
      : null;
  if (!product || !ink || !isStyle(style) || !cells?.length) {
    return new Response("Invalid design", { status: 400 });
  }

  const icons = await getPublicIconsByNames(filledCells(cells).map((c) => c.icon));
  const art = cells.map((c) => {
    if (!c) return BLANK;
    const icon = icons.get(c.icon);
    return c.variant === "fill" ? icon?.pixels_fill : icon?.pixels;
  });
  if (art.some((p) => !p)) return new Response("Icon not found", { status: 404 });

  const png = new Resvg(printSvg(product, art as string[], style, ink.hex)).render().asPng();
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      // Redrawing an icon changes its print file, so let CDNs keep it a day, not forever.
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
