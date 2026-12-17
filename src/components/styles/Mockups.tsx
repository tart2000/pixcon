import type { Variant } from "@/lib/pixels";
import type { ShowSwatch } from "@/lib/stylePages";
import type { StyleId } from "@/lib/svg";
import { IconGlyph } from "../IconGlyph";

/** An icon of the page: its two drawings. */
export type Glyph = { name: string; pixels: string; fill: string | null };

/** How the page draws everything: the style, the variant, the grid and the colours picked in its toolbar. */
export type Look = { style: StyleId; variant: Variant; grid: boolean; c: ShowSwatch };

/** One icon in the page's look; the fill falls back to the regular drawing when there's none. */
export function Ico({
  g,
  look,
  size,
  color,
  grid = false,
  className,
}: {
  g: Glyph | undefined;
  look: Look;
  size: number;
  color: string;
  grid?: boolean;
  className?: string;
}) {
  if (!g) return <span style={{ width: size, height: size }} className="inline-block shrink-0" />;
  const pixels = (look.variant === "fill" && g.fill) || g.pixels;
  return (
    <IconGlyph
      pixels={pixels}
      style={look.style}
      size={size}
      color={color}
      grid={grid && look.grid}
      className={`shrink-0 transition-[fill] ${className ?? ""}`}
    />
  );
}

const mix = (a: string, pct: number, b = "#ffffff") => `color-mix(in srgb, ${a} ${pct}%, ${b})`;
const title = (name: string) => name.replace(/-/g, " ");

type Props = { look: Look; ui: (name: string) => Glyph | undefined; feature: Glyph[] };

/** A phone app: greeting, a highlight card, a list and a tab bar. */
export function PhoneMockup({ look, ui, feature }: Props) {
  const { c } = look;
  const tabs = ["home", "magnifying-glass", "heart", "bell", "user"];
  const rows = [
    { icon: feature[1], text: "Daily quest", sub: "3 of 5 done" },
    { icon: feature[2], text: "New badge", sub: "Unlocked today" },
    { icon: feature[3], text: "Club night", sub: "Friday, 9 pm" },
  ];
  return (
    <div className="mx-auto w-full max-w-[290px] rounded-[2.6rem] p-2.5 shadow-xl" style={{ background: c.main }}>
      <div className="flex aspect-[9/18.5] flex-col overflow-hidden rounded-[2.1rem]" style={{ background: c.secondary, color: c.main }}>
        <div className="flex items-center justify-between px-6 pt-3 font-mono text-[10px] font-semibold">
          <span>9:41</span>
          <span className="h-5 w-20 rounded-full" style={{ background: c.main }} />
          <span>100%</span>
        </div>
        <div className="flex items-center justify-between px-5 pt-5">
          <div className="flex flex-col">
            <span className="text-[11px] opacity-60">Good morning</span>
            <span className="font-display text-2xl leading-none">Hello, Pixel</span>
          </div>
          <span className="flex size-10 items-center justify-center rounded-full" style={{ background: c.accent }}>
            <Ico g={ui("user")} look={look} size={22} color={c.main} />
          </span>
        </div>
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-2xl p-4" style={{ background: c.main, color: c.secondary }}>
          <Ico g={feature[0]} look={look} size={64} color={c.accent} />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-display text-xl leading-none capitalize">{title(feature[0]?.name ?? "")}</span>
            <span className="text-[11px] opacity-70">Your weekly streak: 12 days</span>
            <span className="mt-1 h-1.5 w-full rounded-full" style={{ background: mix(c.secondary, 25, c.main) }}>
              <span className="block h-full w-2/3 rounded-full" style={{ background: c.accent }} />
            </span>
          </div>
        </div>
        <div className="mt-4 flex flex-1 flex-col gap-2 px-4">
          {rows.map((r) => (
            <div key={r.text} className="flex items-center gap-3 rounded-xl bg-white/70 p-2.5">
              <span className="flex size-10 items-center justify-center rounded-lg" style={{ background: c.accent }}>
                <Ico g={r.icon} look={look} size={24} color={c.main} />
              </span>
              <div className="flex flex-col">
                <span className="text-[13px] font-semibold">{r.text}</span>
                <span className="text-[11px] opacity-60">{r.sub}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mx-3 mb-3 flex items-center justify-between rounded-2xl px-3 py-2" style={{ background: c.main }}>
          {tabs.map((t, i) => (
            <span
              key={t}
              className="flex size-10 items-center justify-center rounded-xl"
              style={{ background: i === 0 ? c.accent : "transparent" }}
            >
              <Ico g={ui(t)} look={look} size={22} color={i === 0 ? c.main : c.secondary} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A SaaS dashboard: sidebar, search, figures, a chart and a list. */
export function DashboardMockup({ look, ui, feature }: Props) {
  const { c } = look;
  const nav = [
    { icon: "home", label: "Overview" },
    { icon: "inbox", label: "Inbox" },
    { icon: "chart-bar", label: "Analytics" },
    { icon: "calendar", label: "Calendar" },
    { icon: "users-three", label: "Team" },
    { icon: "gear", label: "Settings" },
  ];
  const kpis = [
    { icon: "users-three", value: "12.4k", label: "Visitors" },
    { icon: "credit-card", value: "€8,210", label: "Revenue" },
    { icon: "lightning", value: "98%", label: "Uptime" },
  ];
  const bars = [40, 62, 48, 80, 56, 92, 70, 64, 86, 74, 96, 60];
  const items = [
    { icon: "envelope", text: "Weekly report sent", time: "2 min" },
    { icon: "check", text: "Deploy succeeded", time: "1 h" },
    { icon: "star", text: "New 5-star review", time: "3 h" },
  ];
  return (
    <div className="flex aspect-[16/10] w-full overflow-hidden rounded-2xl text-[12px] shadow-xl" style={{ background: "#ffffff", color: c.main }}>
      <aside className="hidden w-[24%] shrink-0 flex-col gap-1 p-3 sm:flex" style={{ background: c.main, color: c.secondary }}>
        <div className="mb-3 flex items-center gap-2 px-2 pt-1">
          <Ico g={feature[0]} look={look} size={26} color={c.accent} />
          <span className="font-display text-lg leading-none capitalize">{title(feature[0]?.name ?? "")}</span>
        </div>
        {nav.map((n, i) => (
          <span
            key={n.label}
            className="flex items-center gap-2.5 rounded-lg px-2 py-1.5"
            style={i === 2 ? { background: c.accent, color: c.main } : undefined}
          >
            <Ico g={ui(n.icon)} look={look} size={18} color={i === 2 ? c.main : c.secondary} />
            {n.label}
          </span>
        ))}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4" style={{ background: mix(c.secondary, 60) }}>
        <div className="flex items-center gap-2">
          <span className="flex h-8 flex-1 items-center gap-2 rounded-lg bg-white px-2.5 opacity-90">
            <Ico g={ui("magnifying-glass")} look={look} size={16} color={c.main} />
            <span className="opacity-50">Search…</span>
          </span>
          <span className="flex size-8 items-center justify-center rounded-lg bg-white">
            <Ico g={ui("bell")} look={look} size={18} color={c.main} />
          </span>
          <span className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-semibold" style={{ background: c.main, color: c.secondary }}>
            <Ico g={ui("plus")} look={look} size={14} color={c.accent} />
            New
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {kpis.map((k) => (
            <div key={k.label} className="flex flex-col gap-1.5 rounded-xl bg-white p-2.5">
              <span className="flex size-7 items-center justify-center rounded-md" style={{ background: c.accent }}>
                <Ico g={ui(k.icon)} look={look} size={16} color={c.main} />
              </span>
              <span className="font-display text-xl leading-none">{k.value}</span>
              <span className="text-[10px] opacity-60">{k.label}</span>
            </div>
          ))}
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-5 gap-2">
          <div className="col-span-3 flex flex-col gap-2 rounded-xl bg-white p-2.5">
            <span className="flex items-center gap-1.5 font-semibold">
              <Ico g={ui("chart-line")} look={look} size={14} color={c.main} />
              This year
            </span>
            <div className="flex min-h-0 flex-1 items-end gap-1">
              {bars.map((h, i) => (
                <span key={i} className="flex-1 rounded-sm" style={{ height: `${h}%`, background: i === 10 ? c.accent : mix(c.main, 80) }} />
              ))}
            </div>
          </div>
          <div className="col-span-2 flex flex-col gap-1.5 rounded-xl bg-white p-2.5">
            {items.map((it) => (
              <span key={it.text} className="flex items-center gap-2">
                <Ico g={ui(it.icon)} look={look} size={16} color={c.main} />
                <span className="min-w-0 flex-1 truncate text-[10px]">{it.text}</span>
                <span className="text-[9px] opacity-50">{it.time}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The tee's outline, sleeves and neck, in a 300×320 box. */
const SHIRT =
  "M104 18 C118 34 182 34 196 18 L262 44 C272 48 278 56 282 66 L298 118 L250 134 L238 104 L238 300 C238 306 234 310 228 310 L72 310 C66 310 62 306 62 300 L62 104 L50 134 L2 118 L18 66 C22 56 28 48 38 44 Z";

/** A tee with one big icon printed on the chest. */
export function ShirtMockup({ look, feature }: Omit<Props, "ui">) {
  const { c } = look;
  return (
    <div className="@container relative flex aspect-square w-full items-center justify-center rounded-2xl" style={{ background: c.accent }}>
      <svg viewBox="0 0 300 320" className="w-[78%] drop-shadow-xl" aria-hidden>
        <path d={SHIRT} fill={c.main} />
        <path d="M104 18 C118 34 182 34 196 18" fill="none" stroke={mix(c.main, 75, "#000")} strokeWidth="6" />
      </svg>
      {/* Sized on the frame's width so the print stays on the chest at any card size. */}
      <div className="absolute top-[32%] left-1/2 -translate-x-1/2">
        <Ico g={feature[0]} look={look} size={110} color={c.accent} className="block size-[28cqw]" />
      </div>
    </div>
  );
}

/** A gig poster: the icon huge, a title, small print. */
export function PosterMockup({ look, feature }: Omit<Props, "ui">) {
  const { c } = look;
  const name = title(feature[0]?.name ?? "pixel");
  return (
    <div className="@container flex aspect-square w-full items-center justify-center rounded-2xl" style={{ background: mix(c.secondary, 50, c.main) }}>
      {/* Everything is sized on the frame's width (cqw) so the poster scales as one piece. */}
      <div
        className="flex h-[86cqw] w-[64.5cqw] flex-col justify-between overflow-hidden p-[4.5cqw] shadow-xl"
        style={{ background: c.main, color: c.accent }}
      >
        <div className="flex justify-between font-mono text-[2.6cqw] tracking-widest uppercase opacity-80">
          <span>Vol. 11</span>
          <span>Pixicons</span>
        </div>
        <div className="flex justify-center">
          <Ico g={feature[0]} look={look} size={150} color={c.accent} grid className="block size-[36cqw]" />
        </div>
        <div className="flex min-w-0 flex-col gap-[0.6cqw]">
          <span className="truncate font-display text-[7cqw] leading-[0.95] uppercase">{name}</span>
          <span className="truncate font-display text-[7cqw] leading-[0.95] uppercase" style={{ color: c.secondary }}>
            club night
          </span>
          <div className="mt-[1.5cqw] flex items-center justify-between gap-[2cqw]">
            <span className="truncate font-mono text-[2.6cqw] tracking-widest uppercase opacity-80">Fri 11.11 · 9 pm</span>
            <span className="flex shrink-0 gap-[1cqw]">
              {feature.slice(1, 4).map((g) => (
                <Ico key={g.name} g={g} look={look} size={14} color={c.secondary} className="block size-[3.6cqw]" />
              ))}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A sheet of die-cut stickers, slightly askew. */
export function StickersMockup({ look, feature }: Omit<Props, "ui">) {
  const { c } = look;
  const spots = [
    { x: 8, y: 8, s: 34, r: -8, bg: c.main, ink: c.accent, round: false },
    { x: 54, y: 6, s: 26, r: 7, bg: c.accent, ink: c.main, round: true },
    { x: 58, y: 48, s: 32, r: -4, bg: "#ffffff", ink: c.main, round: false },
    { x: 10, y: 56, s: 28, r: 10, bg: "#ffffff", ink: c.main, round: true },
    { x: 38, y: 36, s: 22, r: 14, bg: c.secondary, ink: c.main, round: false },
    { x: 80, y: 28, s: 16, r: -12, bg: c.main, ink: c.secondary, round: true },
  ];
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-2xl" style={{ background: mix(c.secondary, 70, c.main) }}>
      {spots.map((p, i) => (
        <div
          key={i}
          className="absolute flex items-center justify-center border-[5px] border-white shadow-lg"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.s}%`,
            aspectRatio: "1",
            rotate: `${p.r}deg`,
            background: p.bg,
            borderRadius: p.round ? "999px" : "22%",
          }}
        >
          <Ico g={feature[i % feature.length]} look={look} size={Math.round(p.s * 2.4)} color={p.ink} className="h-[62%] w-[62%]" />
        </div>
      ))}
    </div>
  );
}

/** A home screen of app icons. */
export function AppIconsMockup({ look, feature }: Omit<Props, "ui">) {
  const { c } = look;
  const tiles = feature.slice(0, 8);
  const combos = [
    [c.main, c.accent],
    [c.accent, c.main],
    ["#ffffff", c.main],
    [c.main, c.secondary],
  ];
  return (
    <div
      className="flex aspect-square w-full items-center justify-center rounded-2xl p-[8%]"
      style={{ background: `linear-gradient(160deg, ${mix(c.accent, 55, c.secondary)}, ${mix(c.main, 35, c.secondary)})` }}
    >
      <div className="grid w-full grid-cols-4 gap-x-[6%] gap-y-[9%]">
        {tiles.map((g, i) => {
          const [bg, ink] = combos[i % combos.length];
          return (
            <div key={g.name} className="flex flex-col items-center gap-1.5">
              <span className="flex aspect-square w-full items-center justify-center rounded-[24%] shadow-md" style={{ background: bg }}>
                <Ico g={g} look={look} size={40} color={ink} className="h-[62%] w-[62%]" />
              </span>
              <span className="w-full truncate text-center text-[10px] font-medium capitalize" style={{ color: c.main }}>
                {title(g.name)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
