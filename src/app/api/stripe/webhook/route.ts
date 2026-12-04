import type Stripe from "stripe";
import { stripe } from "@/lib/merch/stripe";
import { confirmOrder, createDraftOrder, SITE_URL } from "@/lib/merch/printful";
import { SHIPPING_PRICE, findProduct, findProductInk, isStyle, isVariant, printUrl } from "@/lib/merch/products";
import { decodeCells, filledCells } from "@/lib/composition";
import { STYLES } from "@/lib/svg";
import { fulfillBundle } from "@/lib/bundle";
import { sql } from "@/lib/db";
import { sendEmail } from "@/lib/email";

/**
 * Stripe calls this when a checkout is paid: a shop order goes on to Printful and is confirmed there; a bundle purchase is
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

  const order = await createDraftOrder({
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
  // Created as a draft, then confirmed: Printful bills us and prints it. If confirming fails, the draft stays
  // and the admins' email says so.
  const confirmed = await confirmOrder(order).then(
    () => true,
    (e) => (console.error(`Confirming Printful order ${order.id} failed:`, e), false),
  );

  // Tell the admins. Stripe retries the webhook on an error, so a failed email is only logged (the order went through).
  const what = `${product.name} · ${cells.length === 1 ? cells[0]!.icon : `${filledCells(cells).length} icons`} · ${m.color} ${m.size}`;
  await notifyAdmins({
    what,
    quantity,
    paid: (session.amount_total ?? 0) / 100,
    customer: `${shipping.name}, ${address.city ?? ""} (${address.country ?? ""})`,
    printfulId: order.id,
    confirmed,
  }).catch((e) => console.error(`Order email for ${session.id} failed:`, e));

  // And the buyer: what they ordered and when it should arrive (Stripe sends the receipt on its own).
  const email = session.customer_details?.email;
  if (email) {
    const icons = cells.length === 1 ? cells[0]!.icon : filledCells(cells).map((c) => c.icon).join(", ");
    await sendOrderConfirmation({
      to: email,
      item: `${quantity} × ${product.label}`,
      details: [
        `${STYLES.find((st) => st.id === m.style)?.label} ${icons} in ${ink.name.toLowerCase()}`,
        ...(product.catalog.colors.length > 1 ? [m.color] : []),
        ...(product.catalog.colors[0].sizes.length > 1 ? [`size ${m.size}`] : []),
      ].join(" · "),
      paid: (session.amount_total ?? 0) / 100,
      address: [
        shipping.name,
        address.line1,
        address.line2,
        [address.postal_code, address.city].filter(Boolean).join(" "),
        address.country && new Intl.DisplayNames(["en"], { type: "region" }).of(address.country),
      ].filter((l): l is string => !!l),
    }).catch((e) => console.error(`Buyer email for ${session.id} failed:`, e));
  }
  return order;
}

/** The buyer's "thanks for your order" email. */
function sendOrderConfirmation(o: { to: string; item: string; details: string; paid: number; address: string[] }) {
  const p = (text: string, style = "") => `<p style="margin:0 0 12px${style}">${text}</p>`;
  return sendEmail({
    to: o.to,
    subject: "Your Pixicons order",
    text: `Thanks for your order!

${o.item}
${o.details}
Total paid: ${euros.format(o.paid)}

Shipping to:
${o.address.join("\n")}

It's printed just for you and usually arrives in 5 to 10 business days. Your receipt comes in a separate email from Stripe.

Any question? Just reply to this email.

Pixicons · ${SITE_URL}`,
    html: `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;color:#171717;max-width:520px;line-height:1.5">
${p("Thanks for your order!")}
<div style="border:1px solid #eaeaea;border-radius:8px;padding:16px;margin:0 0 16px">
${p(`<strong>${escape(o.item)}</strong><br>${escape(o.details)}`)}
${p(`Total paid: <strong>${euros.format(o.paid)}</strong>`, ";margin:0")}
</div>
${p(`Shipping to:<br>${o.address.map(escape).join("<br>")}`)}
${p("It’s printed just for you and usually arrives in 5 to 10 business days.")}
${p("Your receipt comes in a separate email from Stripe. Any question? Just reply to this email.", ";color:#737373;font-size:14px")}
${p(`Pixicons · <a href="${SITE_URL}" style="color:#737373">pixicons.io</a>`, ";color:#737373;font-size:14px")}
</div>`,
  });
}

const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

/** "New order" email to every admin, with a link to Printful's orders. */
async function notifyAdmins(o: {
  what: string;
  quantity: number;
  paid: number;
  customer: string;
  printfulId: number;
  confirmed: boolean;
}) {
  const admins = (await sql`SELECT email FROM users WHERE role = 'admin'`) as { email: string }[];
  const url = "https://www.printful.com/dashboard/default/orders";
  const lines = [
    `${o.quantity} × ${o.what}`,
    `Paid ${euros.format(o.paid)} by ${o.customer}`,
    o.confirmed
      ? `Printful order #${o.printfulId} is confirmed and on its way to print.`
      : `Printful order #${o.printfulId} couldn't be confirmed: it's waiting as a draft, confirm it by hand.`,
  ];
  await Promise.all(
    admins.map((a) =>
      sendEmail({
        to: a.email,
        subject: `${o.confirmed ? "New shop order" : "⚠️ Shop order to confirm"} · ${o.what}`,
        text: `${lines.join("\n")}\n\n${url}`,
        html: `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;color:#171717;max-width:520px;line-height:1.5">
${lines.map((l) => `<p style="margin:0 0 8px">${escape(l)}</p>`).join("\n")}
<p><a href="${url}" style="display:inline-block;background:#171717;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">Open Printful orders</a></p>
</div>`,
      }),
    ),
  );
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
