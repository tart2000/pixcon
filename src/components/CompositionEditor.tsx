"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { matchesQuery } from "@/lib/alts";
import { COMPOSITION_SIZES, artGrid, encodeCells, type CompositionSize, type Slot } from "@/lib/composition";
import type { Composition } from "@/lib/compositions";
import type { Variant } from "@/lib/pixels";
import type { StyleId } from "@/lib/svg";
import { deleteComposition, saveComposition } from "@/app/account/compositions/actions";
import { IconGlyph } from "./IconGlyph";
import { Segmented } from "./Segmented";
import { StyleSelect } from "./StyleSelect";
import { ChevronIcon, CloseIcon, RedoIcon, UndoIcon } from "./UiIcons";

type Item = { name: string; alts: string[]; pixels: string; fill: string | null };

const SIZE_OPTIONS = COMPOSITION_SIZES.map((n) => ({ id: String(n) as `${CompositionSize}`, label: String(n) }));
const VARIANT_OPTIONS = [
  { id: "regular", label: "Regular" },
  { id: "fill", label: "Fill" },
] as const;

/**
 * Composition editor: the grid of slots as it will print (click one to pick its icon, drag to reorder), the icon
 * library to pick from, and the slot's own settings (variant, move, remove). "Send to shop" opens the shop on it.
 */
export function CompositionEditor({
  composition,
  icons,
  back,
}: {
  composition: Composition;
  icons: Item[];
  /** Where the header's back link goes: the account's list, or the admin's for someone else's composition. */
  back: { href: string; label: string };
}) {
  const [name, setName] = useState(composition.name);
  const [style, setStyle] = useState<StyleId>(composition.style);
  // The slots with their undo history: every change to them (pick, move, empty, variant, size) is one step.
  const [hist, setHist] = useState<{ slots: Slot[]; past: Slot[][]; future: Slot[][] }>(() => ({
    slots: fit(composition.cells, composition.size),
    past: [],
    future: [],
  }));
  const { slots, past, future } = hist;
  const setSlots = (next: Slot[] | ((s: Slot[]) => Slot[])) =>
    setHist((h) => {
      const n = typeof next === "function" ? next(h.slots) : next;
      if (JSON.stringify(n) === JSON.stringify(h.slots)) return h;
      return { slots: n, past: [...h.past.slice(-99), h.slots], future: [] };
    });
  const undo = () => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setHist({ slots: prev, past: past.slice(0, -1), future: [slots, ...future] });
    setSelected((i) => Math.min(i, prev.length - 1));
  };
  const redo = () => {
    if (!future.length) return;
    const [next, ...rest] = future;
    setHist({ slots: next, past: [...past, slots], future: rest });
    setSelected((i) => Math.min(i, next.length - 1));
  };
  const [selected, setSelected] = useState(() => Math.max(0, slots.findIndex((s) => !s)));
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropOn, setDropOn] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(() => snapshot(composition.name, composition.style, composition.cells));
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const byName = useMemo(() => new Map(icons.map((i) => [i.name, i])), [icons]);
  const filtered = useMemo(() => icons.filter((i) => matchesQuery(i, query)), [icons, query]);
  const size = slots.length as CompositionSize;
  const { cols } = artGrid(size);
  const dirty = snapshot(name, style, slots) !== saved;
  // Slots can be left empty on purpose (they print as gaps): one icon is enough to order.
  const ready = slots.some(Boolean);
  const current = slots[selected];
  const currentIcon = current ? byName.get(current.icon) : undefined;

  const pixelsOf = (slot: Slot) => {
    const icon = slot && byName.get(slot.icon);
    return icon ? (slot.variant === "fill" && icon.fill ? icon.fill : icon.pixels) : null;
  };

  const update = (i: number, slot: Slot) => setSlots((s) => s.map((x, n) => (n === i ? slot : x)));

  /** Put an icon in the selected slot (keeping its variant when the icon has a fill), then move on to the next empty one. */
  const pick = (item: Item) => {
    const variant: Variant = current?.variant === "fill" && item.fill ? "fill" : "regular";
    const next = slots.map((x, n) => (n === selected ? { icon: item.name, variant } : x));
    setSlots(next);
    const empty = next.findIndex((x, n) => !x && n > selected);
    const anyEmpty = next.findIndex((x) => !x);
    if (empty >= 0) setSelected(empty);
    else if (anyEmpty >= 0) setSelected(anyEmpty);
  };

  const swap = (a: number, b: number) => {
    if (a === b || b < 0 || b >= slots.length) return;
    setSlots((s) => s.map((x, n) => (n === a ? s[b] : n === b ? s[a] : x)));
  };

  const resize = (n: CompositionSize) => {
    setSlots((s) => fit(s, n));
    setSelected((i) => Math.min(i, n - 1));
  };

  const setAllVariants = (variant: Variant) =>
    setSlots((s) => s.map((x) => x && { ...x, variant: variant === "fill" && byName.get(x.icon)?.fill ? "fill" : "regular" }));

  const save = () =>
    new Promise<void>((resolve, reject) => {
      start(async () => {
        setError(null);
        try {
          await saveComposition(composition.id, { name, style, size, cells: slots });
          setSaved(snapshot(name, style, slots));
          resolve();
        } catch {
          setError("Couldn't save. Please try again.");
          reject();
        }
      });
    });

  const sendToShop = async () => {
    if (!ready) return;
    if (dirty) await save().catch(() => null);
    const params = new URLSearchParams({
      product: "tshirt",
      style,
      icons: encodeCells(slots),
      compo: String(composition.id),
    });
    // A full load: the shop reads its link from `location` as it first renders, which a client-side
    // navigation hasn't updated yet (it would open on the default icon).
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- on purpose, see above.
    window.location.assign(`/shop?${params}`);
  };

  // ⌘Z / ⇧⌘Z (or Ctrl), except while typing the name or a search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const remove = () => {
    if (!confirm(`Delete “${name}”?`)) return;
    start(() => deleteComposition(composition.id));
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link href={back.href} className="flex items-center gap-1 self-start text-sm text-muted hover:text-foreground">
          <ChevronIcon dir="left" />
          {back.label}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <input
            className="input h-12 min-w-0 flex-1 px-3 font-display text-3xl"
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            aria-label="Name"
          />
          <span className="text-xs text-muted" aria-live="polite">
            {pending ? "Saving…" : dirty ? "Unsaved changes" : "Saved"}
          </span>
          <button className="btn" onClick={remove} disabled={pending}>
            Delete
          </button>
          <button className="btn" onClick={() => save().catch(() => null)} disabled={pending || !dirty}>
            Save
          </button>
          <button
            className="btn-primary"
            onClick={sendToShop}
            disabled={pending || !ready}
            title={ready ? "Open the shop with this composition (empty slots print as gaps)" : "Pick an icon first"}
          >
            Send to shop →
          </button>
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-4 lg:sticky lg:top-20">
          <div className="flex flex-wrap items-center gap-2">
            <StyleSelect value={style} onChange={setStyle} />
            <Segmented
              label="Number of icons"
              options={SIZE_OPTIONS}
              value={String(size) as `${CompositionSize}`}
              onChange={(v) => resize(Number(v) as CompositionSize)}
            />
            <span className="text-sm text-muted">icons</span>
            <span className="ml-auto flex gap-1">
              <button className="btn-icon" onClick={undo} disabled={!past.length} title="Undo (⌘Z)" aria-label="Undo">
                <UndoIcon />
              </button>
              <button className="btn-icon" onClick={redo} disabled={!future.length} title="Redo (⇧⌘Z)" aria-label="Redo">
                <RedoIcon />
              </button>
            </span>
          </div>

          {/* The grid as it prints: the room between icons matches the print file's (see ART_GAP). */}
          <div className="rounded-xl border border-border bg-background p-[6%]">
            <div className="grid gap-[3%]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {slots.map((slot, i) => {
                const pixels = pixelsOf(slot);
                const active = i === selected;
                return (
                  <button
                    key={i}
                    draggable={!!slot}
                    onClick={() => setSelected(i)}
                    onDragStart={(e) => {
                      setDragFrom(i);
                      setSelected(i);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(e) => {
                      if (dragFrom === null) return;
                      e.preventDefault();
                      setDropOn(i);
                    }}
                    onDragLeave={() => setDropOn((d) => (d === i ? null : d))}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragFrom !== null) {
                        swap(dragFrom, i);
                        setSelected(i);
                      }
                      setDragFrom(null);
                      setDropOn(null);
                    }}
                    onDragEnd={() => {
                      setDragFrom(null);
                      setDropOn(null);
                    }}
                    title={slot ? `${slot.icon}${slot.variant === "fill" ? " (fill)" : ""} · drag to move` : "Empty: pick an icon"}
                    aria-pressed={active}
                    className={`relative flex aspect-square items-center justify-center rounded-lg transition-colors ${
                      slot ? "cursor-grab active:cursor-grabbing" : "border-2 border-dashed border-border-strong text-muted"
                    } ${active ? "bg-accent-soft ring-2 ring-accent ring-offset-2 ring-offset-background" : "hover:bg-subtle"} ${
                      dropOn === i && dragFrom !== i ? "bg-accent" : ""
                    } ${dragFrom === i ? "opacity-40" : ""}`}
                  >
                    {pixels ? (
                      <IconGlyph pixels={pixels} style={style} size={120} className="pointer-events-none h-auto w-[82%]" />
                    ) : (
                      <span className="text-2xl">+</span>
                    )}
                    <span className="absolute top-1 left-1.5 font-mono text-[10px] text-muted">{i + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* The selected slot's own settings. */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background p-3">
            <span className="font-mono text-sm">
              <span className="text-muted">#{selected + 1}</span> {current ? current.icon : "empty"}
            </span>
            <span className="ml-auto flex flex-wrap items-center gap-2">
              {current && currentIcon?.fill && (
                <Segmented
                  label="Variant"
                  options={VARIANT_OPTIONS}
                  value={current.variant}
                  onChange={(v) => update(selected, { ...current, variant: v })}
                />
              )}
              {current && !currentIcon?.fill && <span className="text-xs text-muted">No fill variant</span>}
              <button className="btn-icon" title="Move earlier" onClick={() => (swap(selected, selected - 1), setSelected(Math.max(0, selected - 1)))} disabled={selected === 0}>
                <ChevronIcon dir="left" />
              </button>
              <button
                className="btn-icon"
                title="Move later"
                onClick={() => (swap(selected, selected + 1), setSelected(Math.min(size - 1, selected + 1)))}
                disabled={selected === size - 1}
              >
                <ChevronIcon dir="right" />
              </button>
              <button className="btn-icon" title="Empty this slot" onClick={() => update(selected, null)} disabled={!current}>
                <CloseIcon />
              </button>
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted">
            Every icon:
            <button className="underline underline-offset-2 hover:text-foreground" onClick={() => setAllVariants("regular")}>
              regular
            </button>
            ·
            <button className="underline underline-offset-2 hover:text-foreground" onClick={() => setAllVariants("fill")}>
              fill (when it has one)
            </button>
          </div>
        </div>

        {/* The library: a click fills the selected slot. */}
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-3">
          <div className="flex items-baseline justify-between gap-2 px-1">
            <span className="text-sm font-semibold">Pick for #{selected + 1}</span>
            <span className="text-xs text-muted">{filtered.length} icons</span>
          </div>
          <input
            className="input h-9 px-3 text-sm"
            placeholder={`Search ${icons.length} icons…`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <ul className="grid max-h-[32rem] grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1 overflow-y-auto">
            {filtered.map((i) => {
              const used = slots.some((s) => s?.icon === i.name);
              return (
                <li key={i.name}>
                  <button
                    title={i.name}
                    onClick={() => pick(i)}
                    className={`flex w-full flex-col items-center gap-1 rounded-md px-1 py-2 transition-colors hover:bg-accent hover:text-on-accent ${
                      used ? "bg-accent-soft" : ""
                    }`}
                  >
                    <IconGlyph pixels={i.pixels} style={style} size={28} />
                    <span className="w-full truncate text-center font-mono text-[10px] opacity-70">{i.name}</span>
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 && <li className="col-span-full py-6 text-center text-sm text-muted">No match.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** The slots, cut or padded with empty ones to `n`. */
const fit = (cells: Slot[], n: number): Slot[] => Array.from({ length: n }, (_, i) => cells[i] ?? null);

/** What gets saved, to tell unsaved changes apart. */
const snapshot = (name: string, style: string, cells: Slot[]) => JSON.stringify([name, style, cells]);
