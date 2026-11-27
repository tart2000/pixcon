import "server-only";
import { sql } from "@/lib/db";
import { kitHash, type KitRow } from "@/lib/kitVersion";
import { logIconEvents } from "@/lib/iconEvents";
import { isPublic } from "@/lib/status";

/**
 * The kit is built from the database when the site deploys (see scripts/build-kit.mjs), and the site only
 * redeploys when someone presses "Publish the kit" on /manage: that publishes the ready icons and calls the
 * Vercel Deploy Hook, once.
 */
export type KitStatus = {
  /** Icons marked ready, waiting to go live. */
  ready: number;
  /** Public icons changed (drawn, renamed, unvalidated, deleted) since the live kit was built. */
  stale: boolean;
  /** A build was asked for and hasn't finished yet. */
  building: boolean;
};

/** Where the kit stands, from the icons /manage has already read (all of them), so the table isn't read twice. */
export async function kitStatus(icons: (KitRow & { status: string })[]): Promise<KitStatus> {
  const [state] = await sql`SELECT built_hash, built_at, requested_at FROM kit_state WHERE id`.catch(() => []);
  const built = state?.built_hash as string | null | undefined;
  const building = !!state?.requested_at && (!state.built_at || state.requested_at > state.built_at);
  const live = icons.filter((i) => isPublic(i.status));
  return {
    ready: icons.filter((i) => i.status === "ready").length,
    // Unknown until a production build records what it holds. While a build runs, the live kit is the previous one
    // and the icons just published differ from it: that's what the build is for, not a change to publish again.
    stale: !building && !!built && built !== kitHash(live),
    building,
  };
}

/**
 * Go live: last batch's new icons become validated and the ready ones become new, in one statement, then redeploy so
 * the kit (and npm, and the bundle) follow.
 */
export async function publishKit(userId: number): Promise<void> {
  const hook = process.env.VERCEL_DEPLOY_HOOK;
  if (!hook) throw new Error("VERCEL_DEPLOY_HOOK is not set");
  const changed = await sql`
    UPDATE icons SET status = CASE status WHEN 'new' THEN 'validated' ELSE 'new' END, updated_at = now()
    WHERE status IN ('new', 'ready')
    RETURNING id, name, status
  `;
  // The history notes the icons that went live; last batch's turning validated is just bookkeeping.
  await logIconEvents(
    userId,
    changed.filter((r) => r.status === "new") as { id: number; name: string }[],
    "publish",
  );
  const res = await fetch(hook, { method: "POST" });
  if (!res.ok) throw new Error(`The deploy hook answered HTTP ${res.status}`);
  await sql`UPDATE kit_state SET requested_at = now() WHERE id`;
}
