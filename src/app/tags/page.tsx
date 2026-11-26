import Link from "next/link";
import { sharedGalleryIcons } from "@/lib/galleryIcons";
import { pageMeta } from "@/lib/meta";
import { MIN_TAG_ICONS, tagPages } from "@/lib/tags";
import { TagList } from "@/components/TagList";
import { ChevronIcon } from "@/components/UiIcons";

export const metadata = pageMeta(
  "Icon tags",
  "Every tag in Pixicons, from animals to weather: each one leads to its free pixel icons.",
  "/tags",
);

// Built with each deploy, like the tag pages it lists.
export const revalidate = false;

export default async function TagsPage() {
  const pages = tagPages(await sharedGalleryIcons());
  const counts = new Map([...pages].map(([t, icons]) => [t, icons.length]));
  const tags = [...pages.keys()].sort();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10">
      <div className="flex flex-col gap-4">
        <Link href="/icons" className="flex w-fit items-center gap-1 text-sm text-muted hover:text-foreground">
          <ChevronIcon dir="left" />
          All icons
        </Link>
        <h1 className="font-display text-5xl">Icon tags</h1>
        <p className="max-w-2xl text-muted">
          {tags.length} tags shared by at least {MIN_TAG_ICONS} icons. Pick one to see its pixel icons.
        </p>
      </div>
      <TagList tags={tags} counts={counts} />
    </div>
  );
}
