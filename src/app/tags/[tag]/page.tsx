import Link from "next/link";
import { notFound } from "next/navigation";
import { sharedGalleryIcons } from "@/lib/galleryIcons";
import { pageMeta } from "@/lib/meta";
import { iconUrl } from "@/lib/paths";
import { DEFAULT_STYLE, STYLES } from "@/lib/svg";
import { tagLabel, tagPages, tagPath } from "@/lib/tags";
import { KitIcon, KitScript } from "@/components/KitIcon";
import { ChevronIcon } from "@/components/UiIcons";
import { TagList } from "@/components/TagList";

type Props = PageProps<"/tags/[tag]">;

const SITE = "https://www.pixicons.io";
/** How many other tags are suggested under the icons. */
const RELATED_TAGS = 24;

// Like the icon pages: built with each deploy (each kit publish redeploys), and only for tags with enough icons.
export const revalidate = false;
export const dynamicParams = false;

export async function generateStaticParams() {
  return [...tagPages(await sharedGalleryIcons()).keys()].map((tag) => ({ tag }));
}

const findTag = async ({ params }: Props) => {
  const tag = decodeURIComponent((await params).tag);
  const pages = tagPages(await sharedGalleryIcons());
  return { tag, icons: pages.get(tag), pages };
};

export async function generateMetadata(props: Props) {
  const { tag, icons } = await findTag(props);
  if (!icons) return {};
  const label = tagLabel(tag);
  const names = icons.slice(0, 5).map((i) => i.name).join(", ");
  return pageMeta(
    `${label} pixel icons`,
    `${icons.length} free ${tag.replace(/-/g, " ")} pixel icons (${names}…), in ${STYLES.length} styles, regular or fill. Copy the HTML, or download them as SVG or PNG.`,
    tagPath(tag),
  );
}

export default async function TagPage(props: Props) {
  const { tag, icons, pages } = await findTag(props);
  if (!icons) notFound();
  const label = tagLabel(tag);
  const words = tag.replace(/-/g, " ");

  // Tags these icons share most often, among those with a page.
  const counts = new Map<string, number>();
  for (const i of icons) for (const a of i.alts) if (a !== tag && pages.has(a)) counts.set(a, (counts.get(a) ?? 0) + 1);
  const related = [...counts].sort((a, b) => b[1] - a[1]).slice(0, RELATED_TAGS).map(([t]) => t);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${label} pixel icons`,
      url: SITE + tagPath(tag),
      isAccessibleForFree: true,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: icons.length,
        itemListElement: icons.map((i, n) => ({ "@type": "ListItem", position: n + 1, url: SITE + iconUrl(i.name), name: i.name })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Icons", item: `${SITE}/icons` },
        { "@type": "ListItem", position: 2, name: "Tags", item: SITE + tagPath() },
        { "@type": "ListItem", position: 3, name: label, item: SITE + tagPath(tag) },
      ],
    },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10">
      <script
        type="application/ld+json"
        // JSON can't close the script tag once "<" is escaped.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <KitScript />
      <div className="flex flex-col gap-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted">
          <Link href="/icons" className="flex items-center gap-1 hover:text-foreground">
            <ChevronIcon dir="left" />
            All icons
          </Link>
          <span aria-hidden>/</span>
          <Link href={tagPath()} className="hover:text-foreground">
            Tags
          </Link>
        </nav>
        <h1 className="font-display text-5xl">{label} pixel icons</h1>
        <p className="max-w-2xl text-muted">
          {icons.length} free {words} pixel icons, each drawn on an 11×11 grid. Open one to pick among {STYLES.length}{" "}
          styles, regular or fill, and any colour, then paste the HTML or download it as SVG or PNG.
        </p>
      </div>

      <ul
        className="grid overflow-hidden rounded-lg border border-border bg-background"
        style={{ gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))" }}
      >
        {icons.map((i) => (
          <li key={i.id} className="bg-background shadow-[1px_1px_0_0_var(--border)]">
            <Link
              href={iconUrl(i.name)}
              prefetch={false}
              className="flex flex-col items-center gap-3 px-3 pt-8 pb-4 transition-colors hover:bg-subtle"
            >
              <KitIcon name={i.name} pixels={i.pixels} style={DEFAULT_STYLE} variant="regular" size={48} />
              <span className="w-full truncate text-center font-mono text-xs text-muted">{i.name}</span>
            </Link>
          </li>
        ))}
      </ul>

      {related.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-3xl">Related tags</h2>
          <TagList tags={related} />
        </section>
      )}
    </div>
  );
}
