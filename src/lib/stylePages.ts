import { PALETTE } from "./palette";
import type { StyleId } from "./svg";

/** A style's own page: a showcase of the whole library drawn in it. */
export const stylePath = (style?: StyleId) => (style ? `/styles/${style}` : "/styles");

/** Colours a style page can be shown in: the site's black, white and lime, then every theme of the palette. */
export const SWATCHES = [{ name: "Ink", main: "#171717", secondary: "#fafafa", accent: "#b6f23d" }, ...PALETTE] as const;
export type ShowSwatch = { name: string; main: string; secondary: string; accent: string };

type StyleCopy = {
  /** Short line under the title. */
  tagline: string;
  /** A paragraph about the look, for the page and its description. */
  about: string;
  /** What it suits best, a few words each. */
  bestFor: string[];
  /** The icon the style is shown with first, and whether it looks best filled. */
  hero: string;
  fill?: boolean;
};

export const STYLE_COPY: Record<StyleId, StyleCopy> = {
  pixel: {
    tagline: "Square pixels, crisp and true to the grid.",
    about:
      "The purest take on the 11×11 grid: every pixel a hard square, nothing softened, nothing hidden. It reads sharp at 16 px and turns bold and graphic when blown up.",
    bestFor: ["Retro games", "Dev tools", "Bold posters", "Favicons"],
    hero: "space-invaders",
  },
  mosaic: {
    tagline: "Little square tiles, set with a groove.",
    about:
      "Each pixel becomes a tile, set apart by a thin joint and carved with a groove, like a mosaic floor. Crafty and tactile, it shines big, on walls, packaging and prints.",
    bestFor: ["Packaging", "Wayfinding", "Craft brands", "Big prints"],
    hero: "fountain",
  },
  studs: {
    tagline: "Studded bricks, like a toy construction set.",
    about:
      "Rows of bricks with a stud on every pixel, lit from the top left. Playful and solid, it makes any icon look like it was built by hand on a baseplate.",
    bestFor: ["Kids' apps", "Toy shops", "Workshops", "Stickers"],
    hero: "scout",
  },
  quirky: {
    tagline: "Slightly warped pixels, never quite square.",
    about:
      "The same grid, gently bent: every corner nudged a little, always the same way, so icons line up but feel hand-cut. Friendly without losing the pixel spirit.",
    bestFor: ["Indie brands", "Zines", "Friendly SaaS", "Illustration"],
    hero: "cat",
  },
  rounded: {
    tagline: "The same pixels, every corner softened.",
    about:
      "Full-size pixels with every corner rounded, inside and out. The calmest of the styles: it keeps the grid, drops the harshness, and sits well next to modern UI type.",
    bestFor: ["Product UI", "Mobile apps", "Dashboards", "Docs"],
    hero: "heart",
    fill: true,
  },
  blob: {
    tagline: "Fully round corners, like little bubbles.",
    about:
      "Every pixel rounded all the way, so shapes look blown out of bubbles. Soft, cute and very readable, it's the style for anything that should feel friendly.",
    bestFor: ["Games", "Kids' brands", "Chat apps", "Merch"],
    hero: "ghost",
  },
  liquid: {
    tagline: "Pixels that melt into each other.",
    about:
      "Neighbouring pixels flow together with soft fillets, even across diagonals, so lines read as one continuous stroke. Pixel-born, but smooth as a vector icon.",
    bestFor: ["SaaS", "Landing pages", "Navigation", "Branding"],
    hero: "bicycle",
  },
  "liquid-blob": {
    tagline: "Melted pixels with fully round curves.",
    about:
      "The roundest liquid: pixels melt together and every curve goes all the way round. The signature Pixicons look, bubbly and smooth at any size.",
    bestFor: ["Brands", "Apps", "Merch", "Social posts"],
    hero: "eyes",
  },
  retro: {
    tagline: "Glowing scanlines, like an old CRT screen.",
    about:
      "Each row of pixels split into two rounded scanlines, like a picture on an old tube screen. Nostalgic and techy, it loves dark backgrounds and neon colours.",
    bestFor: ["Arcade", "Synthwave", "Music", "Event posters"],
    hero: "computer-retro",
    fill: true,
  },
  stitch: {
    tagline: "Every pixel a cross, like embroidery.",
    about:
      "Cross-stitch on canvas: every pixel an X, and neighbouring crosses join at their tips. Warm, crafty and handmade, and ready to actually be embroidered.",
    bestFor: ["Textile", "Craft shops", "Patches", "Cosy brands"],
    hero: "cactus",
  },
  knit: {
    tagline: "Rows of chevrons, like a cosy jumper.",
    about:
      "Two little chevrons per pixel, so rows zigzag like knitted wool. Seasonal, soft and full of texture, it turns any icon into a Christmas jumper motif.",
    bestFor: ["Winter campaigns", "Apparel", "Cafés", "Greeting cards"],
    hero: "hat-winter",
  },
  dots: {
    tagline: "Four dots per pixel, like an LED board.",
    about:
      "Each pixel lit by four round dots, like a scoreboard or a train's destination sign. Electric and lively, it begs to be shown big and bright.",
    bestFor: ["Signage", "Sport", "Transport", "Tech events"],
    hero: "gamepad",
  },
  halftone: {
    tagline: "Print dots that grow into a solid core.",
    about:
      "A dot per pixel, bigger the deeper it sits in the shape, so edges sparkle and centres go solid. A screen-printed, comic-book feel, best with the fill variant.",
    bestFor: ["Print", "Comics", "Editorial", "Screen-printing"],
    hero: "mug",
    fill: true,
  },
  grainy: {
    tagline: "Inked tiles with a worn grain, like a stamp.",
    about:
      "Square tiles printed with a worn grain, specks missing along the edges like a well-used rubber stamp. Raw and analogue, it adds texture to clean layouts.",
    bestFor: ["Packaging", "Coffee shops", "Stationery", "Editorial"],
    hero: "octopus",
  },
  patchwork: {
    tagline: "Solid and checkered patches, stitched together.",
    about:
      "The grid cut into patches, some solid, some checkered, always in step. Graphic and quilt-like, it gives even the simplest icon a pattern of its own.",
    bestFor: ["Fashion", "Textile", "Posters", "Brand patterns"],
    hero: "skull",
    fill: true,
  },
};

/** Icons the hero cycles through, and that posters, shirts and stickers pick from: the most graphic ones. */
export const SHOWCASE_ICONS = [
  "space-invaders", "ghost", "cat", "skull", "eyes", "bicycle", "cactus", "dragon", "banana", "octopus", "robot",
  "crown", "fire", "mushroom-retro", "pizza", "coffee", "cherries", "rubber-duck", "heart",
  "star", "sun", "moon", "planet", "palm-tree", "campfire", "gamepad", "joystick", "alien", "poop-smile",
  "sparkles", "lightning", "snail", "owl", "penguin", "whale", "frog-face", "panda-face", "diplodocus",
  "hot-air-balloon", "lighthouse", "mountains", "tent", "icecream-cone", "avocado", "watermelon", "disco-ball",
  "headphones", "cassette", "floppy-disk", "computer-retro", "game-console-handheld", "trophy", "diamond-gem",
  "crystal-ball", "potion", "genie-lamp", "hat-winter", "fountain", "scout", "mug", "teddy-bear", "flamingo",
  "butterfly", "jellyfish", "volcano", "rainbow", "lollipop", "cupcake", "flower-retro", "bee", "pumpkin-carved",
];

/** Interface icons the app and dashboard mock-ups use, by role. */
export const UI_ICONS = [
  "home", "magnifying-glass", "heart", "bell", "user", "chat", "gear", "chart-bar", "chart-line", "folder",
  "calendar", "envelope", "plus", "inbox", "users-three", "credit-card", "lightning", "map-pin", "music-note",
  "camera", "bookmark", "share", "download", "check", "star", "clock", "trophy", "fire", "cart-shopping", "sliders",
];

/** The icon that leads the "Up close" tiles, and the interface icons mixed in between the graphic ones there. */
export const CLOSE_LEAD = "banana";
export const CLOSE_UI = ["click", "toggle-on", "magnifying-glass", "code-sandbox", "bell", "gear"];

/** The last cell of the library wall, an "and more" link to every icon. */
export const MORE_ICON = "dots-three";

/** Sample of the whole library shown in the page's wall. */
export const WALL_SIZE = 48;
