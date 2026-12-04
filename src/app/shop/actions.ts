"use server";

import { headers } from "next/headers";
import { getPublicIconsByNames } from "@/lib/db";
import { requireAdmin } from "@/lib/viewer";
import { encodeCells, filledCells, isCompositionSize, type Slot } from "@/lib/composition";
import { STYLES } from "@/lib/svg";
import { SHIPPING_COUNTRIES, SHIPPING_PRICE, findColor, findProduct, findProductInk, isStyle, isVariant, priceOf } from "@/lib/merch/products";
import { stripe } from "@/lib/merch/stripe";
import { SITE_URL } from "@/lib/merch/printful";

/** Stripe product tax codes: "General - Tangible Goods" and "Shipping". */
const TAX_CODE_GOODS = "txcd_99999999";
const TAX_CODE_SHIPPING = "txcd_92010001";

/** `cells`: the icon, or a composition's icons in order (admins only for now); `compo`, the composition it came from. */
export type Design = { product: string; cells: Slot[]; compo?: number; style: string; ink: string; color: string; size: string };

/**
 * Create a Stripe Checkout for one design and return its URL. Everything is checked and priced again here: the browser
 * only says what was picked. The design rides along in the session's metadata for the webhook.
 */
export async function startCheckout(design: Design) {
  const product = findProduct(design.product);
  const color = product && findColor(product, design.color);
  const ink = product && findProductInk(product, design.ink);
  const sized = color?.sizes.find((s) => s.size === design.size);
  const cells = design.cells;
  // Composition slots may be left empty, on purpose; there's always at least one icon.
  const filled = filledCells(cells);
  const single = cells.length === 1;
  if (
    !product || !ink || !color || !sized || !isStyle(design.style) || !filled.length ||
    !(single || isCompositionSize(cells.length)) || !filled.every((c) => isVariant(c.variant))
  ) {
    throw new Error("Invalid design");
  }
  if (!single) await requireAdmin();
  const icons = await getPublicIconsByNames(filled.map((c) => c.icon));
  if (filled.some((c) => !icons.get(c.icon) || (c.variant === "fill" && !icons.get(c.icon)!.pixels_fill))) {
    throw new Error("Icon not found");
  }
  // One icon keeps its own fields; a composition rides as "heart,cat.fill,…" (Stripe metadata values: 500 characters).
  const art: Record<string, string> = single
    ? { icon: filled[0].icon, variant: filled[0].variant }
    : { icons: encodeCells(cells), ...(design.compo && { compo: String(design.compo) }) };
  if ((art.icons?.length ?? 0) > 500) throw new Error("Invalid design");

  const style = STYLES.find((s) => s.id === design.style)!.label;
  const origin = (await headers()).get("origin") ?? SITE_URL;
  const back = `/shop?${new URLSearchParams({
    product: product.slug,
    ...art,
    style: design.style,
    ink: ink.hex.slice(1),
    ...(product.catalog.colors.length > 1 && { color: color.name.toLowerCase() }),
    ...(color.sizes.length > 1 && { size: sized.size }),
  })}`;

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        adjustable_quantity: { enabled: true, minimum: 1, maximum: 10 },
        price_data: {
          currency: "eur",
          unit_amount: Math.round(priceOf(product, sized.cost) * 100),
          tax_behavior: "inclusive",
          product_data: {
            name: single ? `${product.label} · ${filled[0].icon}` : `${product.label} · ${filled.length} icons`,
            // Colour and size only when there's a choice (Printful's mug and sticker sizes are in inches).
            description: [
              single
                ? `${style} ${filled[0].variant} icon in ${ink.name.toLowerCase()}`
                : `${style} icons in ${ink.name.toLowerCase()}: ${filled.map((c) => c.icon).join(", ")}`,
              ...(product.catalog.colors.length > 1 ? [color.name] : []),
              ...(color.sizes.length > 1 ? [sized.size] : []),
            ].join(" · "),
            tax_code: TAX_CODE_GOODS,
          },
        },
      },
    ],
    // Stripe Tax works out the VAT already included in our prices, from the shipping address and the
    // account's registrations (France, small seller: French VAT on EU sales under €10,000 a year).
    automatic_tax: { enabled: true },
    shipping_address_collection: { allowed_countries: [...SHIPPING_COUNTRIES] },
    shipping_options: [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: "Standard shipping",
          fixed_amount: { amount: Math.round(SHIPPING_PRICE * 100), currency: "eur" },
          tax_behavior: "inclusive",
          tax_code: TAX_CODE_SHIPPING,
          // Printful prints in 2–5 business days, then 3–6 days of delivery in the EU.
          delivery_estimate: { minimum: { unit: "business_day", value: 5 }, maximum: { unit: "business_day", value: 10 } },
        },
      },
    ],
    // Couriers ask for it to arrange the delivery.
    phone_number_collection: { enabled: true },
    metadata: {
      product: product.slug,
      ...art,
      style: design.style,
      ink: ink.hex,
      color: color.name,
      size: sized.size,
      variant_id: String(sized.variantId),
    },
    success_url: `${origin}/shop/thanks?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${back}`,
  });
  // Returned rather than redirected to: a server-action redirect to another site reaches the
  // client as a thrown error, which would flash the error message before Stripe loads.
  return session.url!;
}
