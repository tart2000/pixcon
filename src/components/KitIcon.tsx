"use client";

import Script from "next/script";
import type { Variant } from "@/lib/pixels";
import { GRID_CLASS } from "@/lib/kit";
import type { StyleId } from "@/lib/svg";
import { IconGlyph } from "./IconGlyph";

/**
 * The kit is built from the database with the site (npm run build), so it holds the same icons as the pages. In dev,
 * public/kit/pixicons.js is whatever was last built locally: draw the icons here instead.
 */
const USE_KIT = process.env.NODE_ENV === "production";

/** Loads the site's own copy of the kit once, for the KitIcons on the page. */
export function KitScript() {
  return USE_KIT ? <Script src="/kit/pixicons.js" strategy="afterInteractive" /> : null;
}

/**
 * An icon drawn by the Pixicons kit in the browser: a few bytes of HTML instead of its SVG, which adds up over a
 * thousand tiles. The kit falls back to the regular variant when there's no fill, like the gallery. Needs KitScript.
 */
export function KitIcon({
  name,
  pixels,
  style,
  variant,
  size,
  color,
  grid = false,
  className = "",
}: {
  name: string;
  /** What to draw without the kit (dev). */
  pixels: string;
  style: StyleId;
  variant: Variant;
  size: number;
  color?: string | null;
  grid?: boolean;
  className?: string;
}) {
  if (!USE_KIT) return <IconGlyph pixels={pixels} style={style} size={size} color={color} grid={grid} className={className} />;
  return (
    <i
      aria-hidden
      className={`px px-${name} px-${style} px-${variant}${grid ? ` px-${GRID_CLASS}` : ""} ${className}`}
      style={{ fontSize: size, width: size, height: size, ...(color && { color }) }}
    />
  );
}
