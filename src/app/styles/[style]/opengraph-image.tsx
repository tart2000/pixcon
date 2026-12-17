import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { sharedGalleryIcons } from "@/lib/galleryIcons";
import { decode } from "@/lib/pixels";
import { SHOWCASE_ICONS, STYLE_COPY, SWATCHES } from "@/lib/stylePages";
import { iconSvg, STYLES } from "@/lib/svg";

// The share image of a style's page: its name big, in its own colours, next to a block of icons drawn in it.
export const revalidate = false;
export const generateStaticParams = () => STYLES.map((s) => ({ style: s.id }));
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A Pixicons icon style";

const asset = (file: string) => readFile(join(process.cwd(), "src/assets", file));
const img = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

export default async function Image({ params }: { params: Promise<{ style: string }> }) {
  const id = (await params).style;
  const style = STYLES.find((s) => s.id === id);
  if (!style) notFound();
  const copy = STYLE_COPY[style.id];
  // The site's default look (Ink), the same for every style.
  const c = SWATCHES[0];
  const [display, mono, icons] = await Promise.all([asset("LondrinaSolid-Regular.ttf"), asset("GeistMono-Regular.ttf"), sharedGalleryIcons()]);
  const byName = new Map(icons.map((i) => [i.name, i]));
  const picks = [copy.hero, ...SHOWCASE_ICONS.filter((n) => n !== copy.hero)].flatMap((n) => byName.get(n) ?? []).slice(0, 9);
  const draw = (i: (typeof picks)[number], color: string) =>
    img(iconSvg(decode((copy.fill && i.fill) || i.pixels), style.id, { color }));

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: c.secondary, padding: 56, gap: 56 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          <span style={{ fontFamily: "Londrina", fontSize: 44, color: c.main }}>Pixicons</span>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <span style={{ fontFamily: "Londrina", fontSize: style.label.length > 8 ? 120 : 150, lineHeight: 0.9, color: c.main }}>
              {style.label}
            </span>
            <span
              style={{ fontFamily: "Londrina", fontSize: 64, lineHeight: 1, color: c.main, background: c.accent, padding: "0 12px", alignSelf: "flex-start" }}
            >
              pixel icons
            </span>
          </div>
          <span style={{ fontFamily: "Mono", fontSize: 24, color: c.main }}>{copy.tagline}</span>
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            width: 518,
            height: 518,
            background: c.main,
            borderRadius: 40,
            padding: 34,
            gap: 18,
          }}
        >
          {picks.map((i, n) => (
            <img key={i.name} src={draw(i, n === 4 ? c.secondary : c.accent)} width={138} height={138} alt="" />
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Londrina", data: display, style: "normal", weight: 400 },
        { name: "Mono", data: mono, style: "normal", weight: 400 },
      ],
    },
  );
}
