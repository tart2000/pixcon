"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { KIT_SCRIPT, kitTag } from "@/lib/kit";
import { setIconColor, useIconColor } from "@/lib/iconColor";
import { PALETTE } from "@/lib/palette";
import type { Variant } from "@/lib/pixels";
import { CLOSE_LEAD, CLOSE_UI, MORE_ICON, SWATCHES, STYLE_COPY, stylePath, type ShowSwatch } from "@/lib/stylePages";
import { STYLES, type StyleId } from "@/lib/svg";
import { CodeBlock } from "../CodeBlock";
import { Segmented } from "../Segmented";
import { ChevronIcon } from "../UiIcons";
import {
  AppIconsMockup,
  DashboardMockup,
  Ico,
  PhoneMockup,
  PosterMockup,
  ShirtMockup,
  StickersMockup,
  type Glyph,
  type Look,
} from "./Mockups";

/** How long the hero shows each icon, in ms. */
const HERO_EVERY = 2400;

/** A fixed shuffle of a list for a seed: the same seed always gives the same order (seed 0 keeps it as is). */
function shuffled<T>(list: T[], seed: number): T[] {
  if (!seed) return list;
  const out = [...list];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const mix = (a: string, pct: number, b = "#ffffff") => `color-mix(in srgb, ${a} ${pct}%, ${b})`;

/** The site's theme variables, set to the picked colours, so buttons, code and controls follow them. */
const themeVars = (c: ShowSwatch) =>
  ({
    "--background": "#ffffff",
    "--foreground": c.main,
    "--on-foreground": "#ffffff",
    "--subtle": c.secondary,
    "--muted": mix(c.main, 70, "#666666"),
    "--border": mix(c.main, 14),
    "--border-strong": mix(c.main, 30),
    "--accent": c.accent,
    "--on-accent": c.main,
    "--accent-soft": c.accent,
    "--highlight": c.accent,
    "--edge": c.accent,
    "--icon-color": c.main,
    "--ring": mix(c.accent, 60, "transparent"),
    background: c.secondary,
    color: c.main,
  }) as CSSProperties;

export function StyleShowcase({
  style,
  icons,
  featured,
  wall,
  total,
}: {
  style: StyleId;
  /** Every icon the page may draw, by name. */
  icons: Record<string, Glyph>;
  /** Graphic icons for the hero, posters, shirts and stickers, the style's own first. */
  featured: string[];
  /** A sample of the whole library. */
  wall: string[];
  /** Public icons in the library. */
  total: number;
}) {
  const copy = STYLE_COPY[style];
  const index = STYLES.findIndex((s) => s.id === style);
  const label = STYLES[index].label;
  const prev = STYLES[(index + STYLES.length - 1) % STYLES.length];
  const next = STYLES[(index + 1) % STYLES.length];

  // The site's active colour (the one the header's picker saves), so the page and the rest of the site never differ.
  // SWATCHES[0] is the default theme, SWATCHES[i] is PALETTE[i - 1]; picking one here changes it everywhere.
  const active = useIconColor();
  const swatch = active ? PALETTE.findIndex((s) => s.main === active) + 1 : 0;
  const setSwatch = useCallback((i: number) => setIconColor(i === 0 ? null : PALETTE[i - 1].main), []);
  const [variant, setVariant] = useState<Variant>(copy.fill ? "fill" : "regular");
  const [grid, setGrid] = useState(false);
  const [seed, setSeed] = useState(0);
  const [heroAt, setHeroAt] = useState(0);

  const c = SWATCHES[swatch];

  const look: Look = { style, variant, grid, c };
  const get = useCallback((name: string) => icons[name], [icons]);
  // The style's own icon leads until the first shuffle.
  const feature = useMemo(() => shuffled(featured, seed).map(get).filter(Boolean) as Glyph[], [featured, seed, get]);
  const at = (n: number) => feature.slice(n).concat(feature.slice(0, n));
  const heroIcons = feature.slice(0, 8);
  const hero = heroIcons[heroAt % heroIcons.length];

  const shuffle = useCallback(() => {
    setSeed(1 + Math.floor(Math.random() * 1e9));
    setHeroAt(0);
  }, []);
  const step = useCallback((d: number) => setSwatch((swatch + d + SWATCHES.length) % SWATCHES.length), [swatch, setSwatch]);

  // The hero runs through a few icons on its own.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setHeroAt((n) => n + 1), HERO_EVERY);
    return () => clearInterval(id);
  }, [seed]);

  // Like a palette generator: space shuffles, the arrows change colour.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, button, a, [contenteditable]")) return;
      if (e.code === "Space") {
        e.preventDefault();
        shuffle();
      } else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shuffle, step]);

  const tiles = [
    { bg: c.main, ink: c.accent, span: "col-span-2 row-span-2 aspect-square", width: "w-[52%]", size: 260 },
    { bg: c.accent, ink: c.main, span: "aspect-square", width: "w-[50%]", size: 96 },
    { bg: "#ffffff", ink: c.main, span: "aspect-square", width: "w-[50%]", size: 96 },
    { bg: c.secondary, ink: c.main, span: "aspect-square", width: "w-[50%]", size: 96 },
    { bg: c.main, ink: c.secondary, span: "aspect-square", width: "w-[50%]", size: 96 },
    { bg: "#ffffff", ink: c.main, span: "col-span-2 aspect-[2/1]", width: "w-[24%]", size: 120 },
    { bg: c.accent, ink: c.main, span: "aspect-square", width: "w-[50%]", size: 96 },
    { bg: c.main, ink: c.accent, span: "aspect-square", width: "w-[50%]", size: 96 },
  ];
  // Graphic icons (the lead first until a shuffle) take turns with interface ones; a shuffle mixes both.
  const graphic = at(8).filter((g) => !CLOSE_UI.includes(g.name));
  const lead = !seed && graphic.find((g) => g.name === CLOSE_LEAD);
  const graphics = lead ? [lead, ...graphic.filter((g) => g !== lead)] : graphic;
  const uis = shuffled(CLOSE_UI, seed).map(get).filter(Boolean) as Glyph[];
  const close = tiles.map((_, i) => (i % 2 && uis.length ? uis[(i >> 1) % uis.length] : graphics[i >> 1]));
  // The library wall ends on a "…" cell, and holds just enough icons for that cell to close a full row.
  const wallRef = useRef<HTMLUListElement>(null);
  const [cols, setCols] = useState(0);
  useEffect(() => {
    const ul = wallRef.current;
    if (!ul) return;
    const ro = new ResizeObserver(() => setCols(getComputedStyle(ul).gridTemplateColumns.split(" ").length));
    ro.observe(ul);
    return () => ro.disconnect();
  }, []);
  const more = get(MORE_ICON);
  const shown = cols ? Math.max(cols - 1, Math.floor((wall.length + 1) / cols) * cols - 1) : wall.length - 1;
  const wallIcons = wall.filter((n) => n !== MORE_ICON).slice(0, shown);

  const iconLink = (name: string) => `/icons?${new URLSearchParams({ icon: name, style })}`;

  return (
    <div
      className="relative -mt-8 -mb-8 ml-[calc(50%-50vw)] w-screen transition-colors duration-300 sm:-mt-10 sm:-mb-10"
      style={themeVars(c)}
    >
      {/* ---- Hero ---- */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 pb-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-14 lg:pb-20">
        <div className="flex flex-col gap-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm" style={{ color: mix(c.main, 70, c.secondary) }}>
            <Link href={stylePath()} className="hover:underline">
              Styles
            </Link>
            <span aria-hidden>/</span>
            <span>{label}</span>
            <span className="ml-auto flex gap-1">
              <Link href={stylePath(prev.id)} className="btn-icon" title={`Previous style: ${prev.label}`}>
                <ChevronIcon dir="left" />
              </Link>
              <Link href={stylePath(next.id)} className="btn-icon" title={`Next style: ${next.label}`}>
                <ChevronIcon dir="right" />
              </Link>
            </span>
          </nav>
          <span className="self-start rounded-full px-3 py-1 font-mono text-xs tracking-[0.2em] uppercase" style={{ background: c.accent }}>
            Style {String(index + 1).padStart(2, "0")} / {STYLES.length}
          </span>
          <h1 className="font-display text-6xl leading-[0.9] sm:text-8xl">
            {label}
            <br />
            <span className="mark">pixel icons</span>
          </h1>
          <p className="max-w-lg text-xl">{copy.tagline}</p>
          <p className="max-w-lg opacity-75">{copy.about}</p>
          <div className="mt-2 flex flex-wrap gap-4">
            <Link href={`/icons?style=${style}`} className="btn-fun btn-fun-primary">
              <Ico g={get("eyes")} look={look} size={20} color="currentColor" />
              Browse {total} icons
            </Link>
            <Link href="/bundle" className="btn-fun">
              <Ico g={get("download")} look={look} size={20} color="currentColor" />
              Get the bundle
            </Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[460px]">
          <div
            className="flex aspect-square items-center justify-center rounded-[2rem] transition-colors duration-300"
            style={{ background: c.main, boxShadow: `10px 10px 0 0 ${c.accent}` }}
          >
            {hero && (
              <div key={`${hero.name}-${seed}`} className="wall-pop">
                <Ico g={hero} look={look} size={300} color={c.accent} grid className="h-auto w-[min(300px,62vw)]" />
              </div>
            )}
          </div>
          {hero && (
            <Link
              href={iconLink(hero.name)}
              className="absolute bottom-4 left-4 rounded-full px-3 py-1 font-mono text-xs"
              style={{ background: c.accent, color: c.main }}
            >
              px-{hero.name}
            </Link>
          )}
        </div>
      </section>

      {/* ---- Toolbar, like a palette generator's ---- */}
      <div
        className="sticky top-14 z-30 border-y backdrop-blur"
        style={{ background: mix(c.secondary, 85, "transparent"), borderColor: mix(c.main, 14, c.secondary) }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Colours">
            {SWATCHES.map((s, i) => (
              <button
                key={s.name}
                role="radio"
                aria-checked={i === swatch}
                title={s.name}
                onClick={() => setSwatch(i)}
                className="flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110"
                style={{ boxShadow: i === swatch ? `0 0 0 2px ${c.main}` : undefined }}
              >
                <span className="flex size-5 overflow-hidden rounded-full">
                  <span className="w-1/2" style={{ background: s.main }} />
                  <span className="w-1/2" style={{ background: s.accent }} />
                </span>
              </button>
            ))}
          </div>
          <Segmented
            label="Variant"
            options={[
              { id: "regular", label: "Regular" },
              { id: "fill", label: "Fill" },
            ]}
            value={variant}
            onChange={setVariant}
          />
          <button onClick={() => setGrid((g) => !g)} aria-pressed={grid} className={grid ? "btn-primary" : "btn"}>
            <Ico g={get("grid")} look={look} size={16} color="currentColor" />
            Grid
          </button>
          <button onClick={shuffle} className="btn ml-auto">
            <Ico g={get("random")} look={look} size={16} color="currentColor" />
            Shuffle
            <kbd className="hidden rounded border px-1 font-mono text-[10px] sm:inline" style={{ borderColor: mix(c.main, 25) }}>
              space
            </kbd>
          </button>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col gap-20 px-4 py-16 sm:gap-28 sm:px-6">
        {/* ---- Up close: big tiles in every pairing of the colours ---- */}
        <section className="flex flex-col gap-8">
          <Heading eyebrow="Up close" title={`${label}, as big as it gets.`} c={c} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {tiles.map((t, i) => {
              const g = close[i % close.length];
              if (!g) return null;
              return (
                <Link
                  key={i}
                  href={iconLink(g.name)}
                  className={`group relative flex items-center justify-center overflow-hidden rounded-2xl transition-[translate,box-shadow,background-color] hover:-translate-y-1 hover:shadow-xl ${t.span}`}
                  style={{ background: t.bg, border: t.bg === "#ffffff" ? `1px solid ${mix(c.main, 12)}` : undefined }}
                >
                  <Ico
                    g={g}
                    look={look}
                    size={t.size}
                    color={t.ink}
                    grid={i === 0}
                    className={`h-auto ${t.width} transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3`}
                  />
                  <span className="absolute bottom-3 left-3 font-mono text-[11px] opacity-70" style={{ color: t.ink }}>
                    {g.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ---- In the wild: mock-ups ---- */}
        <section className="flex flex-col gap-8">
          <Heading eyebrow="In the wild" title="Looks good on everything." c={c} />
          <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
            <Frame label="Mobile app" c={c}>
              <PhoneMockup look={look} ui={get} feature={at(1)} />
            </Frame>
            <Frame label="SaaS dashboard" c={c} center>
              <DashboardMockup look={look} ui={get} feature={at(2)} />
            </Frame>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <Frame label="T-shirt" c={c}>
              <ShirtMockup look={look} feature={at(3)} />
            </Frame>
            <Frame label="Poster" c={c}>
              <PosterMockup look={look} feature={at(4)} />
            </Frame>
            <Frame label="Stickers" c={c}>
              <StickersMockup look={look} feature={at(5)} />
            </Frame>
            <Frame label="App icons" c={c}>
              <AppIconsMockup look={look} feature={at(9)} />
            </Frame>
          </div>
          <p className="text-center text-sm opacity-70">
            Like it on a tee?{" "}
            <Link href="/shop" className="font-semibold underline underline-offset-4">
              Print your own in the shop
            </Link>
            .
          </p>
        </section>

        {/* ---- The library ---- */}
        <section className="flex flex-col gap-8">
          <Heading eyebrow="The library" title={`${total} icons, all in ${label}.`} c={c} />
          <ul
            ref={wallRef}
            className="grid gap-2 sm:gap-3"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))" }}
          >
            {wallIcons.map((name) => {
              const g = get(name);
              if (!g) return null;
              return (
                <li key={name}>
                  <Link
                    href={iconLink(name)}
                    title={name}
                    prefetch={false}
                    className="flex aspect-square items-center justify-center rounded-xl bg-white transition-[background-color,translate] hover:-translate-y-0.5"
                    onMouseEnter={(e) => (e.currentTarget.style.background = c.accent)}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "")}
                  >
                    <Ico g={g} look={look} size={44} color={c.main} />
                  </Link>
                </li>
              );
            })}
            {more && (
              <li>
                <Link
                  href={`/icons?style=${style}`}
                  title="See all icons"
                  className="flex aspect-square items-center justify-center rounded-xl bg-white transition-[background-color,translate] hover:-translate-y-0.5"
                  onMouseEnter={(e) => (e.currentTarget.style.background = c.accent)}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "")}
                >
                  <Ico g={more} look={look} size={44} color={c.main} />
                </Link>
              </li>
            )}
          </ul>
          <Link href={`/icons?style=${style}`} className="btn-fun self-center">
            See all {total} icons in {label} →
          </Link>
        </section>

        {/* ---- Same icon, every style ---- */}
        <section className="flex flex-col gap-8">
          <Heading eyebrow="Other styles" title="One grid, every mood." c={c} />
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {STYLES.map((s) => {
              const current = s.id === style;
              return (
                <li key={s.id}>
                  <Link
                    href={stylePath(s.id)}
                    aria-current={current ? "page" : undefined}
                    className="flex flex-col items-center gap-2 rounded-2xl p-4 transition-[translate] hover:-translate-y-1"
                    style={current ? { background: c.main, color: c.secondary } : { background: "#ffffff" }}
                  >
                    <Ico g={hero} look={{ ...look, style: s.id }} size={72} color={current ? c.accent : c.main} />
                    <span className="font-display text-lg">{s.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ---- Use it ---- */}
        <section className="grid items-start gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <Heading eyebrow="Use it" title="One script, one tag." c={c} align="left" />
            <p className="opacity-75">
              Add the Pixicons kit to your page, then summon any icon in {label} with the <code className="font-mono">px-{style}</code>{" "}
              class. Icons take the size and colour of their text, like a font.
            </p>
            <p className="font-semibold">Best for</p>
            <ul className="flex flex-wrap gap-2">
              {copy.bestFor.map((b) => (
                <li key={b} className="rounded-full px-3 py-1 text-sm" style={{ background: c.accent }}>
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-4">
            <span className="font-mono text-xs opacity-70">In your &lt;head&gt;</span>
            <CodeBlock code={KIT_SCRIPT} />
            <span className="font-mono text-xs opacity-70">Anywhere in your page</span>
            <CodeBlock code={kitTag(hero?.name ?? copy.hero, style, variant, grid)} />
            <Link href="/how-to" className="text-sm font-semibold underline underline-offset-4">
              Read the full guide →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function Heading({ eyebrow, title, c, align = "center" }: { eyebrow: string; title: string; c: ShowSwatch; align?: "center" | "left" }) {
  return (
    <div className={`flex flex-col gap-3 ${align === "center" ? "items-center text-center" : "items-start"}`}>
      <span className="rounded-full px-2.5 py-1 font-mono text-xs tracking-[0.2em] uppercase" style={{ background: c.accent }}>
        {eyebrow}
      </span>
      <h2 className="font-display text-4xl sm:text-5xl">{title}</h2>
    </div>
  );
}

function Frame({ label, c, center = false, children }: { label: string; c: ShowSwatch; center?: boolean; children: React.ReactNode }) {
  return (
    <figure className="flex flex-col gap-3">
      <div className={`flex flex-1 rounded-3xl bg-white p-4 sm:p-6 ${center ? "items-center" : "items-start"}`}>
        <div className="w-full">{children}</div>
      </div>
      <figcaption className="text-center font-mono text-xs tracking-[0.2em] uppercase" style={{ color: mix(c.main, 70, c.secondary) }}>
        {label}
      </figcaption>
    </figure>
  );
}
