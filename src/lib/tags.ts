/** Tags shared by at least this many public icons get their own page (/tags/love): fewer would be thin pages. */
export const MIN_TAG_ICONS = 3;

export const tagPath = (tag?: string) => (tag ? `/tags/${tag}` : "/tags");

/** "hot-dog" → "Hot dog" */
export const tagLabel = (tag: string) => (tag.charAt(0).toUpperCase() + tag.slice(1)).replace(/-/g, " ");

/** The tags with a page, each with its icons (in the given order), most used first. */
export function tagPages<T extends { alts: string[] }>(icons: T[]): Map<string, T[]> {
  const by = new Map<string, T[]>();
  for (const i of icons) for (const a of new Set(i.alts)) by.set(a, [...(by.get(a) ?? []), i]);
  return new Map([...by].filter(([, list]) => list.length >= MIN_TAG_ICONS).sort((a, b) => b[1].length - a[1].length));
}
