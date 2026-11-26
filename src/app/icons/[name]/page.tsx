import { notFound } from "next/navigation";
import { sharedGalleryIcons } from "@/lib/galleryIcons";
import { MIN_TAG_ICONS } from "@/lib/tags";
import { pageMeta } from "@/lib/meta";
import { iconUrl } from "@/lib/paths";
import { CATEGORIES, categoryPath, inCategory } from "@/lib/categories";
import { STYLES } from "@/lib/svg";
import { IconPage } from "@/components/IconPage";

const SITE = "https://www.pixicons.io";

type Props = PageProps<"/icons/[name]">;

/** How many icons sharing a tag are shown under the icon. */
const RELATED = 20;

// One static page per public icon, built ahead and kept until the next deploy: each page reads the whole
// table (for its neighbours), so crawlers re-rendering them would add up. Icons are drawn on a local server
// that can't refresh the live site, and each kit publish redeploys, which rebuilds them all. Any other name
// is a 404 without touching the database.
export const revalidate = false;
export const dynamicParams = false;

const galleryIcons = sharedGalleryIcons;

export async function generateStaticParams() {
  return (await galleryIcons()).map((i) => ({ name: i.name }));
}

const findIcon = async ({ params }: Props) => {
  const name = decodeURIComponent((await params).name);
  const icons = await galleryIcons();
  return { icon: icons.find((i) => i.name === name), icons };
};

export async function generateMetadata(props: Props) {
  const { icon } = await findIcon(props);
  if (!icon) return {};
  const tags = icon.alts.length ? ` (${icon.alts.slice(0, 5).join(", ")})` : "";
  return pageMeta(
    `${icon.name} pixel icon`,
    `Free ${icon.name} pixel icon${tags}, in ${STYLES.length} styles, regular or fill. Copy the HTML, or download it as SVG or PNG.`,
    iconUrl(icon.name),
    `${iconUrl(icon.name)}/opengraph-image`,
  );
}

export default async function Page(props: Props) {
  const { icon, icons } = await findIcon(props);
  if (!icon) notFound();

  // Icons sharing the most tags first, then by name (the list already is).
  const tags = new Set(icon.alts);
  const related = icons
    .filter((i) => i.id !== icon.id)
    .map((i) => ({ i, shared: i.alts.filter((a) => tags.has(a)).length }))
    .filter((r) => r.shared > 0)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, RELATED)
    .map((r) => r.i);

  const categories = CATEGORIES.filter((c) => inCategory(c, icon.alts)).map(({ slug, label }) => ({ slug, label }));
  // Its tags that have their own page; the others link to the search.
  const tagged = icon.alts.filter((a) => icons.filter((i) => i.alts.includes(a)).length >= MIN_TAG_ICONS);
  const url = SITE + iconUrl(icon.name);
  // What the page is about, for search engines: the icon as a free image, and where it sits on the site.
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "ImageObject",
      name: `${icon.name} pixel icon`,
      description: `Free ${icon.name} pixel icon on an 11×11 grid, in ${STYLES.length} styles, regular or fill.`,
      contentUrl: `${url}/opengraph-image`,
      url,
      keywords: icon.alts.join(", "),
      encodingFormat: "image/png",
      isAccessibleForFree: true,
      creditText: "Pixicons",
      creator: { "@type": "Organization", name: "Pixicons", url: SITE },
      copyrightNotice: "Pixicons",
      acquireLicensePage: `${SITE}/how-to`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Icons", item: `${SITE}/icons` },
        ...(categories[0]
          ? [{ "@type": "ListItem", position: 2, name: categories[0].label, item: SITE + categoryPath(categories[0].slug) }]
          : []),
        { "@type": "ListItem", position: categories[0] ? 3 : 2, name: icon.name, item: url },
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
      <IconPage icon={icon} related={related} categories={categories} tagPages={tagged} />
    </>
  );
}
