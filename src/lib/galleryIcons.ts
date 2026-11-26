import "server-only";
import { listGalleryIcons } from "./db";

// A build renders a thousand pages in a row (icons, tags), each needing the whole library: share one read of it
// for a minute.
let memo: { at: number; icons: ReturnType<typeof listGalleryIcons> } | null = null;

export const sharedGalleryIcons = () => {
  if (!memo || Date.now() - memo.at > 60_000) {
    const icons = listGalleryIcons();
    memo = { at: Date.now(), icons };
    icons.catch(() => memo?.icons === icons && (memo = null)); // a failed read isn't kept
  }
  return memo.icons;
};
