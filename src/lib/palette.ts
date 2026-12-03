/**
 * Colour themes the viewer can pick: one hue each, in three tones. `main` is deep (icons, text, buttons: reads on
 * white), `secondary` is its pale tint (page background), `accent` is the same hue, bright (highlights, playful
 * shadows, badges), light enough for `main` text to read on it. Every pair is checked for contrast:
 * main on secondary ≥ 8:1, main on accent ≥ 4.5:1.
 */
export const PALETTE = [
  { name: "Cherry", main: "#8e1b3d", secondary: "#fff1f3", accent: "#ffa3b1" },
  { name: "Tomato", main: "#8d1c11", secondary: "#fef2f0", accent: "#ffa192" },
  { name: "Orange", main: "#773a00", secondary: "#fff2eb", accent: "#ffab70" },
  { name: "Amber", main: "#654201", secondary: "#fff3e5", accent: "#eeb154" },
  { name: "Olive", main: "#474d01", secondary: "#f4f7e5", accent: "#b5c159" },
  { name: "Emerald", main: "#02572f", secondary: "#e9faee", accent: "#6cd092" },
  { name: "Jade", main: "#005545", secondary: "#e5fbf4", accent: "#41d2b3" },
  { name: "Lagoon", main: "#005256", secondary: "#e3fbfc", accent: "#17d0d8" },
  { name: "Ocean", main: "#004d74", secondary: "#edf7fe", accent: "#6ec4ff" },
  { name: "Indigo", main: "#2f429d", secondary: "#f2f5fe", accent: "#a4bbff" },
  { name: "Violet", main: "#553494", secondary: "#f5f3ff", accent: "#c3affe" },
  { name: "Plum", main: "#7a2776", secondary: "#fff0fd", accent: "#f0a1e9" },
] as const;

export type Swatch = (typeof PALETTE)[number];

export const findSwatch = (main: string | null): Swatch | null => PALETTE.find((s) => s.main === main) ?? null;

export const COLOR_KEY = "pixcon:icon-color";

/** Theme the whole UI with a swatch (null = default black/white theme). See `[data-color]` rules in globals.css. */
export function applyTheme(root: HTMLElement, swatch: Swatch | null) {
  if (!swatch) {
    root.removeAttribute("data-color");
    for (const v of ["--main", "--main-secondary", "--main-accent"]) root.style.removeProperty(v);
    return;
  }
  root.setAttribute("data-color", swatch.name.toLowerCase());
  root.style.setProperty("--main", swatch.main);
  root.style.setProperty("--main-secondary", swatch.secondary);
  root.style.setProperty("--main-accent", swatch.accent);
}

/** Inline script applying the saved theme before first paint (no flash of the default theme). */
export const THEME_SCRIPT = `(function(){try{
var p=${JSON.stringify(Object.fromEntries(PALETTE.map((s) => [s.main, [s.name.toLowerCase(), s.secondary, s.accent]])))};
var m=localStorage.getItem(${JSON.stringify(COLOR_KEY)}),s=m&&p[m];if(!s)return;
var r=document.documentElement;r.setAttribute("data-color",s[0]);
r.style.setProperty("--main",m);r.style.setProperty("--main-secondary",s[1]);r.style.setProperty("--main-accent",s[2]);
}catch(e){}})();`;
