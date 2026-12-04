import type Stripe from "stripe";
import { stripe } from "@/lib/merch/stripe";
import { createDraftOrder, SITE_URL } from "@/lib/merch/printful";
import { SHIPPING_PRICE, findProduct, findProductInk, isStyle, isVariant, printUrl } from "@/lib/merch/products";
import { decodeCells, filledCells } from "@/lib/composition";
import { fulfillBundle } from "@/lib/bundle";

/**
 * Stripe calls this when a checkout is paid: a shop order goes on to Printful, as a draft; a bundle purchase is
 * recorded and its download link emailed. Anything but a 2xx makes Stripe retry, so a failure is answered with a 500.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("Webhook secret not set", { status: 500 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  // Card payments complete at once; slower methods confirm later with async_payment_succeeded.
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    if (session.payment_status === "paid") {
      const bundle = session.metadata?.kind === "bundle";
      try {
        await (bundle ? fulfillBundle(session) : sendToPrintful(session));
      } catch (e) {
        console.error(`${bundle ? "Bundle" : "Printful order"} for ${session.id} failed:`, e);
        return new Response(bundle ? "Bundle fulfilment failed" : "Printful order failed", { status: 500 });
      }
    }
  }
  return Response.json({ received: true });
}

async function sendToPrintful(session: Stripe.Checkout.Session) {
  const m = session.metadata ?? {};
  const product = findProduct(m.product);
  const ink = product && findProductInk(product, m.ink);
  // One icon, or a composition's icons (see startCheckout).
  const cells = m.icons
    ? decodeCells(m.icons)
    : m.icon && isVariant(m.variant)
      ? [{ icon: m.icon, variant: m.variant }]
      : null;
  if (!product || !ink || !isStyle(m.style) || !cells?.length || !m.variant_id) {
    throw new Error(`Unexpected metadata: ${JSON.stringify(m)}`);
  }
  const shipping = session.collected_information?.shipping_details;
  if (!shipping) throw new Error("No shipping address");
  const { address } = shipping;

  const [line] = (await stripe().checkout.sessions.listLineItems(session.id)).data;
  const quantity = line?.quantity ?? 1;

  return createDraftOrder({
    // Printful ids are at most 32 characters: the payment intent's fits, the session's doesn't.
    externalId: String(session.payment_intent),
    recipient: {
      name: shipping.name,
      address1: address.line1 ?? "",
      address2: address.line2 ?? undefined,
      city: address.city ?? "",
      state_code: address.state || undefined,
      country_code: address.country ?? "",
      zip: address.postal_code ?? "",
      email: session.customer_details?.email ?? undefined,
      phone: session.customer_details?.phone ?? undefined,
    },
    items: [
      {
        catalogVariantId: Number(m.variant_id),
        quantity,
        retailPrice: (line?.amount_total ?? 0) / 100 / quantity,
        name: `${product.label} · ${cells.length === 1 ? cells[0]!.icon : `${filledCells(cells).length} icons`} · ${m.color} ${m.size}`,
        placement: product.catalog.placement,
        technique: product.catalog.technique,
        fileUrl: SITE_URL + printUrl({ product: product.slug, cells, style: m.style, ink: ink.hex }),
        area: product.catalog.printArea,
      },
    ],
    shipping: SHIPPING_PRICE,
  });
}
