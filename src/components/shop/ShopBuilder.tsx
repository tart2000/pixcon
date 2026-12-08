"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { VARIANTS, type Variant } from "@/lib/pixels";
import type { StyleId } from "@/lib/svg";
import { matchesQuery } from "@/lib/alts";
import { useViewer } from "@/components/AuthProvider";
import Link from "next/link";
import { BLANK, decodeCells, encodeCells, filledCells, type Slot } from "@/lib/composition";
import { ArtSvg } from "../ArtSvg";
import {
  INKS,
  PRODUCTS,
  SHIPPING_PRICE,
  VAT,
  cm,
  findColor,
  findProduct,
  findProductInk,
  inksOf,
  isStyle,
  isVariant,
  priceOf,
  printUrl,
  withVat,
  type Product,
  type ProductColor,
} from "@/lib/merch/products";
import { startCheckout } from "@/app/shop/actions";
import { IconGlyph } from "../IconGlyph";
import { ProductPreview, ProductTabLabel, productTabClass } from "./ProductVisuals";
import { Segmented } from "../Segmented";
import { StyleSelect } from "../StyleSelect";
import { CloseIcon } from "../UiIcons";

type Item = { name: string; alts: string[]; pixels: string; fill: string | null };
type Initial = Record<"product" | "icon" | "icons" | "compo" | "style" | "variant" | "ink" | "color" | "size", string | null>;

const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

const INITIAL_KEYS = ["product", "icon", "icons", "compo", "style", "variant", "ink", "color", "size"] as const;
const noSubscribe = () => () => {};
// The link as the page opened: the creator then rewrites the URL as you go, which mustn't restart it.
let openedWith: string | undefined;
const openedSearch = () => (openedWith ??= location.search);

/**
 * The creator, starting from what the link asks for (?product=mug&icon=cat…). The link is read in the browser so
 * /shop stays a static page: the server renders the defaults (`search` is null until hydrated, and that first
 * creator leaves the URL alone), then the creator remounts with the link's settings.
 */
export function ShopFromUrl({ icons }: { icons: Item[] }) {
  const search = useSyncExternalStore(noSubscribe, openedSearch, () => null);
  // Read the link afresh when /shop is opened again from another page.
  useEffect(() => () => void (openedWith = undefined), []);
  const params = new URLSearchParams(search ?? "");
  const initial = Object.fromEntries(INITIAL_KEYS.map((k) => [k, params.get(k)])) as Initial;
  return <ShopBuilder key={search ?? "server"} icons={icons} initial={initial} syncUrl={search !== null} />;
}

/** Product creator: icon, style, variant and ink on one side, the product (colour, size) on the other. */
export function ShopBuilder({ icons, initial, syncUrl = true }: { icons: Item[]; initial: Initial; syncUrl?: boolean }) {
  // Admin-only bits appear once the session is known (pages stay static).
  const { isAdmin: canEdit } = useViewer();
  const [product, setProduct] = useState<Product>(() => findProduct(initial.product) ?? PRODUCTS[0]);
  const [iconName, setIconName] = useState(
    () => icons.find((i) => i.name === initial.icon)?.name ?? icons.find((i) => i.name === "heart")?.name ?? icons[0]?.name,
  );
  const [style, setStyle] = useState<StyleId>(isStyle(initial.style) ? initial.style : "liquid-blob");
  const [variant, setVariant] = useState<Variant>(isVariant(initial.variant) ? initial.variant : "regular");
  const [color, setColor] = useState<ProductColor>(
    () => findColor(product, initial.color) ?? findColor(product, product.defaultColor)!,
  );
  // Without an ink in the link, whichever of black and white shows on the product.
  const [ink, setInk] = useState(
    () => (initial.ink && findProductInk(product, `#${initial.ink}`)?.hex) || defaultInk(product, color),
  );
  const [size, setSize] = useState(() => (color.sizes.find((s) => s.size === initial.size) ?? defaultSize(color)).size);

  // A composition sent from the admin (?icons=heart,cat.fill,…): every icon of it must be in the shop.
  const [composition, setComposition] = useState<Slot[] | null>(() => {
    const cells = decodeCells(initial.icons);
    return cells && cells.length > 1 && filledCells(cells).every((c) => icons.some((i) => i.name === c.icon)) ? cells : null;
  });
  const compoId = composition && Number(initial.compo) > 0 ? Number(initial.compo) : null;
  const icon = icons.find((i) => i.name === iconName);
  // Icons without a fill variant only come in regular.
  const variants = icon?.fill ? VARIANTS : VARIANTS.filter((v) => v.id === "regular");
  const shownVariant = icon?.fill ? variant : "regular";
  const pixels = icon && (shownVariant === "fill" ? icon.fill! : icon.pixels);
  // What gets printed: the composition's icons, or the one icon.
  const cells: Slot[] = composition ?? (icon ? [{ icon: icon.name, variant: shownVariant }] : []);
  const art = composition
    ? composition.map((c) => {
        if (!c) return BLANK;
        const i = icons.find((x) => x.name === c.icon)!;
        return c.variant === "fill" && i.fill ? i.fill : i.pixels;
      })
    : pixels
      ? [pixels]
      : [];
  const sized = color.sizes.find((s) => s.size === size) ?? defaultSize(color);
  const price = priceOf(product, sized.cost);
  const [paying, startPaying] = useTransition();
  const [payError, setPayError] = useState<string | null>(null);

  // Stripe takes it from here: the action returns its checkout page, which we open.
  const checkout = () =>
    startPaying(async () => {
      setPayError(null);
      try {
        const url = await startCheckout({
          product: product.slug,
          cells,
          ...(compoId && { compo: compoId }),
          style,
          ink,
          color: color.name,
          size: sized.size,
        });
        window.location.assign(url);
      } catch {
        setPayError("Checkout couldn't start. Please try again.");
      }
    });

  /** Switch product, keeping the icon and its style, on that product's default colour. */
  const pickProduct = (p: Product) => {
    const c = findColor(p, p.defaultColor)!;
    setProduct(p);
    setColor(c);
    setSize(defaultSize(c).size);
    // Keep the ink unless the new product can't print it (white on the mug).
    if (!findProductInk(p, ink)) setInk(defaultInk(p, c));
  };

  const pickColor = (c: ProductColor) => {
    setColor(c);
    // Keep the size when the new colour has it.
    if (!c.sizes.some((s) => s.size === size)) setSize(defaultSize(c).size);
  };

  // Mirror the design in the URL so it can be shared or bookmarked; colour and size only when
  // there's a choice (single sizes are Printful's, in inches).
  useEffect(() => {
    if (!icon) return;
    const params = new URLSearchParams({
      product: product.slug,
      ...(composition
        ? { icons: encodeCells(composition), ...(compoId && { compo: String(compoId) }) }
        : { icon: icon.name, variant: shownVariant }),
      style,
      ink: ink.slice(1),
      ...(product.catalog.colors.length > 1 && { color: color.name.toLowerCase() }),
      ...(sizesOf(product).length > 1 && { size: sized.size }),
    });
    if (syncUrl) window.history.replaceState(null, "", `?${params}`);
  }, [syncUrl, product, icon, composition, compoId, style, shownVariant, ink, color, sized]);

  if (!icon || !pixels) return <p className="text-muted">No icons yet.</p>;

  return (
    <div className="flex flex-col gap-8">
      <ProductTabs icons={icons} style={style} value={product} onChange={pickProduct} />
      <div className="grid items-start gap-8 md:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col gap-3 md:sticky md:top-20">
          <ProductPreview product={product} color={color} art={art} style={style} ink={ink} />
          <p className="text-center text-xs text-muted">
            Preview · {product.design.label} · {composition ? `${filledCells(composition).length} icons,` : "icon"}{" "}
            {cm(product.design.width)} wide
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {composition ? (
            <Field
              label="Composition"
              value={`${filledCells(composition).length} icons`}
              action={
                <span className="flex gap-3 text-xs">
                  {compoId && (
                    <Link href={`/account/compositions/${compoId}`} className="text-muted underline underline-offset-2 hover:text-foreground">
                      Edit
                    </Link>
                  )}
                  <button className="text-muted underline underline-offset-2 hover:text-foreground" onClick={() => setComposition(null)}>
                    Single icon instead
                  </button>
                </span>
              }
            >
              <div className="flex items-center justify-center rounded-lg border border-border bg-background p-4">
                <ArtSvg art={art} style={style} className="max-h-40 w-full max-w-72" />
              </div>
            </Field>
          ) : (
            <Field label="Icon" value={icon.name}>
              <IconPicker icons={icons} value={icon.name} onChange={setIconName} style={style} variant={shownVariant} />
            </Field>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <StyleSelect value={style} onChange={setStyle} />
            {!composition && <Segmented label="Variant" options={variants} value={shownVariant} onChange={setVariant} />}
          </div>

          <Field label="Icon colour" value={findProductInk(product, ink)?.name}>
            <Swatches items={inksOf(product).map((i) => ({ id: i.hex, name: i.name, hex: i.hex }))} value={ink} onChange={setInk} />
          </Field>

          {/* One colour only (the mug): nothing to pick. */}
          {product.catalog.colors.length > 1 && (
            <Field label={product.colorLabel} value={color.name}>
              <Swatches
                items={product.catalog.colors.map((c) => ({ id: c.name, name: c.name, hex: c.hex }))}
                value={color.name}
                onChange={(name) => pickColor(findColor(product, name)!)}
              />
            </Field>
          )}

          {/* One size only (mugs): nothing to pick. Sizes this colour lacks stay, struck through. */}
          {sizesOf(product).length > 1 && (
            <Field label="Size" value={sized.size} action={<SizeChart product={product} highlight={sized.size} />}>
              <Segmented
                label="Size"
                options={sizesOf(product).map((size) => ({
                  id: size,
                  label: size,
                  disabled: !color.sizes.some((s) => s.size === size),
                }))}
                value={sized.size}
                onChange={setSize}
              />
            </Field>
          )}

          <div className="flex flex-col gap-3 rounded-lg border border-border bg-background p-4">
            <div className="flex items-baseline justify-between gap-4">
              <div className="flex flex-col">
                <span className="font-semibold">{product.label}</span>
                <span className="text-xs text-muted">{product.description}</span>
              </div>
              <span className="flex flex-col items-end">
                <span className="font-display text-3xl">{euros.format(price)}</span>
                <span className="text-xs text-muted">VAT included</span>
              </span>
            </div>
            <button className="btn-primary h-11" onClick={checkout} disabled={paying || (!!composition && !canEdit)}>
              {paying ? "Opening checkout…" : "Checkout"}
            </button>
            {composition && !canEdit && (
              <p className="text-center text-sm text-muted">Compositions can’t be ordered yet.</p>
            )}
            {payError && <p className="text-center text-sm text-red-600 dark:text-red-400">{payError}</p>}
            <p className="text-center text-xs text-muted">
              Shipping {euros.format(SHIPPING_PRICE)} to the EU · Printed on demand, delivered in 5–10 business days
            </p>
            {canEdit && (
              // What Printful bills us (VAT included), and what's left once VAT and Printful are paid.
              <p className="text-center font-mono text-xs text-muted">
                Printful {euros.format(withVat(sized.cost))} + {euros.format(withVat(product.catalog.shipping))} shipping ·
                margin {euros.format(price / (1 + VAT) - sized.cost)} excl. VAT (dev only)
              </p>
            )}
            {canEdit && (
              <a
                className="text-center text-xs text-muted underline underline-offset-2 hover:text-foreground"
                href={printUrl({ product: product.slug, cells, style, ink })}
                target="_blank"
              >
                Open the print file (dev only)
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The size picked first: the most common one the colour has. */
/** Every size the product comes in, in order (a colour may lack some): the fullest colour's order. */
function sizesOf(p: Product) {
  const order = p.catalog.colors.reduce((a, c) => (c.sizes.length > a.sizes.length ? c : a)).sizes.map((s) => s.size);
  const rank = (size: string) => (order.includes(size) ? order.indexOf(size) : order.length);
  return [...new Set(p.catalog.colors.flatMap((c) => c.sizes.map((s) => s.size)))].sort((a, b) => rank(a) - rank(b));
}

const defaultSize = (c: ProductColor) =>
  ["M", "L", "S", "XL"].map((size) => c.sizes.find((s) => s.size === size)).find(Boolean) ?? c.sizes[0];

/** Big buttons to switch product, each shown with its own icon (`tshirt`, `mug`) in the picked style. */
function ProductTabs({
  icons,
  style,
  value,
  onChange,
}: {
  icons: Item[];
  style: StyleId;
  value: Product;
  onChange: (p: Product) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:max-w-2xl sm:gap-3" role="radiogroup" aria-label="Product">
      {PRODUCTS.map((p) => {
        const active = p.slug === value.slug;
        return (
          <button
            key={p.slug}
            role="radio"
            aria-checked={active}
            aria-label={p.label}
            onClick={() => onChange(p)}
            className={productTabClass(active)}
          >
            <ProductTabLabel product={p} pixels={icons.find((i) => i.name === p.slug)?.pixels} style={style} active={active} />
          </button>
        );
      })}
    </div>
  );
}

/** Black on light colours, white on dark ones (when the product can print white). */
function defaultInk(product: Product, c: ProductColor) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 || !product.whiteInk ? INKS[0].hex : INKS[1].hex;
}

function Field({
  label,
  value,
  action,
  children,
}: {
  label: string;
  value?: string;
  /** Shown at the right end of the label row. */
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2 text-sm">
        <span className="font-semibold">{label}</span>
        {value && <span className="font-mono text-xs text-muted">{value}</span>}
        {action && <span className="ml-auto">{action}</span>}
      </div>
      {children}
    </div>
  );
}

/** "Size chart" link opening the garment's measurements, the picked size highlighted. */
function SizeChart({ product, highlight }: { product: Product; highlight: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const chart = product.catalog.sizeChart;
  if (!chart) return null;
  const sizes = Object.keys(chart.rows[0].values);
  return (
    <>
      <button
        className="text-xs text-muted underline underline-offset-2 hover:text-foreground"
        onClick={() => ref.current?.showModal()}
      >
        Size chart
      </button>
      <dialog
        ref={ref}
        aria-label="Size chart"
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className="m-auto w-[min(40rem,calc(100%-2rem))] rounded-xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex flex-col gap-4 p-4 sm:p-6">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-display text-3xl">Size chart</h2>
            <button className="btn-icon" title="Close (Esc)" onClick={() => ref.current?.close()}>
              <CloseIcon />
            </button>
          </header>
          <p className="text-sm text-muted">
            Measured flat on the garment, in {chart.unit}. Measurements may vary by up to 5 cm.
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-subtle">
                  <th className="px-3 py-2 text-left font-semibold">Size</th>
                  {chart.rows.map((r) => (
                    <th key={r.label} className="px-3 py-2 text-right font-semibold whitespace-nowrap">
                      {r.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sizes.map((s) => (
                  <tr key={s} className={`border-b border-border last:border-0 ${s === highlight ? "bg-subtle font-semibold" : ""}`}>
                    <td className="px-3 py-2 font-mono">{s}</td>
                    {chart.rows.map((r) => (
                      <td key={r.label} className="px-3 py-2 text-right font-mono tabular-nums">
                        {r.values[s as keyof typeof r.values]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </dialog>
    </>
  );
}

/** Round colour buttons; the name shows on hover and next to the field label. */
function Swatches({
  items,
  value,
  onChange,
}: {
  items: { id: string; name: string; hex: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup">
      {items.map((s) => (
        <button
          key={s.id}
          role="radio"
          aria-checked={s.id === value}
          aria-label={s.name}
          title={s.name}
          onClick={() => onChange(s.id)}
          className={`size-8 rounded-full border transition-transform hover:scale-110 ${
            s.id === value ? "border-foreground ring-2 ring-foreground/25 ring-offset-2 ring-offset-background" : "border-border-strong"
          }`}
          style={{ background: s.hex }}
        />
      ))}
    </div>
  );
}

/** The chosen icon, opening a searchable grid of every icon to swap it. */
function IconPicker({
  icons,
  value,
  onChange,
  style,
  variant,
}: {
  icons: Item[];
  value: string;
  onChange: (name: string) => void;
  style: StyleId;
  variant: Variant;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => icons.filter((i) => matchesQuery(i, query)), [icons, query]);
  const current = icons.find((i) => i.name === value)!;

  if (!open)
    return (
      <button className="btn h-14 w-full justify-start gap-3 px-3" onClick={() => setOpen(true)}>
        <IconGlyph pixels={variant === "fill" && current.fill ? current.fill : current.pixels} style={style} size={32} />
        <span className="font-mono">{current.name}</span>
        <span className="ml-auto text-xs font-normal text-muted">Change</span>
      </button>
    );

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-2">
      <div className="flex items-center gap-1">
        <input
          autoFocus
          className="input h-9 flex-1 px-3 text-sm"
          placeholder={`Search ${icons.length} icons…`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        />
        <button className="btn-icon" title="Close" onClick={() => setOpen(false)}>
          <CloseIcon />
        </button>
      </div>
      <ul className="grid max-h-72 grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1 overflow-y-auto">
        {filtered.map((i) => (
          <li key={i.name}>
            <button
              title={i.name}
              onClick={() => {
                onChange(i.name);
                setOpen(false);
                setQuery("");
              }}
              className={`flex w-full flex-col items-center gap-1 rounded-md px-1 py-2 transition-colors hover:bg-subtle ${
                i.name === value ? "bg-subtle" : ""
              }`}
            >
              <IconGlyph pixels={variant === "fill" && i.fill ? i.fill : i.pixels} style={style} size={28} />
              <span className="w-full truncate text-center font-mono text-[10px] text-muted">{i.name}</span>
            </button>
          </li>
        ))}
        {filtered.length === 0 && <li className="col-span-full py-6 text-center text-sm text-muted">No match.</li>}
      </ul>
    </div>
  );
}
