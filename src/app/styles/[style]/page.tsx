import { notFound } from "next/navigation";
import { sharedGalleryIcons } from "@/lib/galleryIcons";
import { pageMeta } from "@/lib/meta";
import { CLOSE_UI, MORE_ICON, STYLE_COPY, SHOWCASE_ICONS, UI_ICONS, WALL_SIZE, stylePath } from "@/lib/stylePages";
import { STYLES } from "@/lib/svg";
import { StyleShowcase } from "@/components/styles/StyleShowcase";

type Props = PageProps<"/styles/[style]">;

const SITE = "https://www.pixicons.io";
/** Icons the page's own controls are drawn with. */
const CONTROLS = ["eyes", "download", "grid", "random"];

// One page per style, built with each deploy like the tag pages, and refreshed daily for new icons.
export const revalidate = 86400;
export const dynamicParams = false;
export const generateStaticParams = () => STYLES.map((s) => ({ style: s.id }));

const findStyle = async ({ params }: Props) => {
  const { style } = await params;
  return STYLES.find((s) => s.id === style);
};

export async function generateMetadata(props: Props) {
  const style = await findStyle(props);
  if (!style) return {};
  const copy = STYLE_COPY[style.id];
  const total = (await sharedGalleryIcons()).length;
  return pageMeta(
    `${style.label} pixel icons`,
    `${total} free ${style.label.toLowerCase()} pixel icons, regular and fill. ${copy.tagline} See them big, on an app, a dashboard, a tee and a poster, then copy the HTML or grab the SVG.`,
    stylePath(style.id),
  );
}

export default async function StylePage(props: Props) {
  const style = await findStyle(props);
  if (!style) notFound();
  const copy = STYLE_COPY[style.id];
  const all = await sharedGalleryIcons();
  const byName = new Map(all.map((i) => [i.name, i]));

  // The style's own icon first, then the graphic ones that exist.
  const featured = [copy.hero, ...SHOWCASE_ICONS.filter((n) => n !== copy.hero)].filter((n) => byName.has(n));
  // A sample spread evenly over the whole library (A to Z).
  const wall = Array.from({ length: Math.min(WALL_SIZE, all.length) }, (_, n) => all[Math.floor((n * all.length) / WALL_SIZE)].name);
  const needed = new Set([...featured, ...UI_ICONS, ...CLOSE_UI, MORE_ICON, ...CONTROLS, ...wall]);
  const icons = Object.fromEntries(
    [...needed].flatMap((n) => {
      const i = byName.get(n);
      return i ? [[n, { name: n, pixels: i.pixels, fill: i.fill }]] : [];
    }),
  );

  const url = SITE + stylePath(style.id);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${style.label} pixel icons`,
      description: copy.about,
      url,
      isAccessibleForFree: true,
      about: { "@type": "Thing", name: `${style.label} icon style` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Styles", item: SITE + stylePath() },
        { "@type": "ListItem", position: 2, name: style.label, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: `Are the ${style.label} pixel icons free?`,
          acceptedAnswer: {
            "@type": "Answer",
            text: `Yes. All ${all.length} icons are free to use in ${style.label} and ${STYLES.length - 1} other styles, as HTML with the Pixicons kit, or as SVG and PNG files.`,
          },
        },
        {
          "@type": "Question",
          name: `How do I use the ${style.label} style on my site?`,
          acceptedAnswer: {
            "@type": "Answer",
            text: `Add the Pixicons script to your page, then write <i class="px px-${copy.hero} px-${style.id} px-regular"></i>. Swap px-regular for px-fill for the solid variant.`,
          },
        },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        // JSON can't close the script tag once "<" is escaped.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <StyleShowcase
        style={style.id}
        icons={icons}
        featured={featured}
        wall={wall.filter((n) => n in icons)}
        total={all.length}
      />
    </>
  );
}
