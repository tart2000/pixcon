import Link from "next/link";
import type Stripe from "stripe";
import { currentUser } from "@/lib/viewer";
import { sql } from "@/lib/db";
import { stripe } from "@/lib/merch/stripe";
import { findOrder } from "@/lib/merch/printful";
import { findProduct } from "@/lib/merch/products";
import { decodeCells, filledCells } from "@/lib/composition";
import { downloadPath } from "@/lib/bundle";
import { STYLES } from "@/lib/svg";

export const metadata = { title: "Your orders" };

/** Where a Printful order is, in the buyer's words. */
const PRINTFUL_STATUS: Record<string, string> = {
  draft: "Received",
  pending: "Received",
  inprocess: "Being printed",
  onhold: "On hold",
  partial: "Partly shipped",
  fulfilled: "Shipped",
  canceled: "Cancelled",
  failed: "Being looked into",
};

const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/**
 * What this account bought: the payments made with its email address at Stripe Checkout (products and the bundle),
 * newest first. Orders aren't stored here; Stripe and Printful hold them.
 */
export default async function AccountOrdersPage() {
  // The layout asks signed-out visitors to sign in; it may render alongside this page, so don't throw here.
  const user = await currentUser();
  if (!user) return null;

  let sessions: Stripe.Checkout.Session[] | null;
  try {
    sessions = (await stripe().checkout.sessions.list({ customer_details: { email: user.email }, limit: 50 })).data.filter(
      (s) => s.payment_status === "paid",
    );
  } catch (e) {
    console.error(`Listing orders for account ${user.id} failed:`, e);
    sessions = null;
  }

  const bundleIds = (sessions ?? []).filter((s) => s.metadata?.kind === "bundle").map((s) => s.id);
  const [purchases, statuses] = await Promise.all([
    bundleIds.length ? sql`SELECT session_id, token FROM purchases WHERE session_id = ANY(${bundleIds})` : [],
    // Where each product order is at Printful, keyed like the webhook sends them: by payment intent.
    Promise.all(
      (sessions ?? [])
        .filter((s) => s.metadata?.kind !== "bundle" && s.payment_intent)
        .map(async (s) => [s.id, (await findOrder(String(s.payment_intent)))?.status] as const),
    ),
  ]);
  const tokenOf = new Map(purchases.map((p) => [p.session_id as string, p.token as string]));
  const statusOf = new Map(statuses);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-4xl">Orders</h1>
        <p className="text-sm text-muted">
          What you bought with <span className="text-foreground">{user.email}</span>. Paid with another email address? Those
          orders don’t show here, but their receipt has everything.
        </p>
      </header>

      {sessions === null ? (
        <p className="rounded-xl border border-border p-6 text-center text-muted">Your orders couldn’t be loaded. Please try again later.</p>
      ) : sessions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong p-10 text-center text-muted">
          No order yet.{" "}
          <Link href="/shop" className="text-foreground underline underline-offset-2">
            Visit the shop
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-background">
          {sessions.map((s) => {
            const bundle = s.metadata?.kind === "bundle";
            const token = tokenOf.get(s.id);
            const status = statusOf.get(s.id);
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{bundle ? "Pixicons bundle" : describe(s.metadata ?? {})}</span>
                  <span className="text-xs text-muted">
                    {day.format(new Date(s.created * 1000))} · {euros.format((s.amount_total ?? 0) / 100)}
                  </span>
                </div>
                {bundle ? (
                  token && (
                    <a href={downloadPath(token)} className="btn h-8">
                      Download
                    </a>
                  )
                ) : (
                  <span className="rounded-full bg-subtle px-2.5 py-1 text-xs">
                    {(status && PRINTFUL_STATUS[status]) ?? "Received"}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** A product order in one line, from its Checkout metadata: "Organic T-shirt · heart · Pixel · Black L". */
function describe(m: Stripe.Metadata) {
  const product = findProduct(m.product);
  const cells = m.icons ? decodeCells(m.icons) : null;
  return [
    product?.label ?? "Order",
    cells ? `${filledCells(cells).length} icons` : m.icon,
    STYLES.find((st) => st.id === m.style)?.label,
    [m.color, m.size].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(" · ");
}
