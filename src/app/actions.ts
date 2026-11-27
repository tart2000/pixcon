"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { sql } from "@/lib/db";
import { CELLS, isValidPixels } from "@/lib/pixels";
import { canDeleteIcon, canEditIcon, isOwnerStatus, isPublic, isStatus, needsDrawing, type Status } from "@/lib/status";
import { cleanAlts } from "@/lib/alts";
import { toSlug } from "@/lib/slug";
import { requireAdmin, requireUser } from "@/lib/viewer";
import { reservedReason } from "@/lib/reserved";
import { publishKit } from "@/lib/kitPublish";
import { logIconEvent } from "@/lib/iconEvents";

const EMPTY = "0".repeat(CELLS);

function cleanName(name: string) {
  const n = toSlug(name);
  if (!n) throw new Error("Name is required");
  const reserved = reservedReason(n);
  if (reserved) throw new Error(`“${n}” is reserved (${reserved})`);
  return n;
}

/** Names are unique slugs; `except` is the icon being renamed. */
async function assertFreeName(name: string, except?: number) {
  const [row] = await sql`SELECT id FROM icons WHERE name = ${name} AND id IS DISTINCT FROM ${except ?? null}`;
  if (row) throw new Error(`An icon named “${name}” already exists`);
}

/**
 * A request still waiting to be drawn (nothing drawn yet) only holds its name:
 * an icon saved under that name takes its place, keeping the request's alts.
 */
async function findRequest(name: string, except?: number): Promise<{ id: number; alts: string[] } | undefined> {
  const [row] = await sql`
    SELECT id, alts FROM icons
    WHERE name = ${name} AND id IS DISTINCT FROM ${except ?? null}
      AND status = 'requested' AND pixels = ${EMPTY} AND (pixels_fill IS NULL OR pixels_fill = ${EMPTY})
  `;
  return row as { id: number; alts: string[] } | undefined;
}

/** `fill` is null when the icon has no fill variant yet. */
function clean(name: string, pixels: string, fill: string | null, status: Status) {
  if (!isValidPixels(pixels) || (fill !== null && !isValidPixels(fill))) throw new Error("Invalid pixels");
  if (!isStatus(status)) throw new Error("Invalid status");
  if (needsDrawing(status)) assertDrawn(pixels, fill);
  return cleanName(name);
}

/** Only icons with both variants drawn can be proposed or marked ready (and so validated). */
function assertDrawn(pixels: string, fill: string | null) {
  if (pixels === EMPTY) throw new Error("Draw the regular variant first");
  if (!fill || fill === EMPTY) throw new Error("Draw the fill variant first");
}

/** Icons only become new, then validated, by publishing the kit; one that already is can stay so. */
function assertNotPublishing(status: Status, before?: { status: string }) {
  if (isPublic(status) && before?.status !== status)
    throw new Error("Icons can’t be published directly: use “Mark ready”, then “Publish the kit” on /manage");
}

function revalidate() {
  revalidatePath("/");
  revalidatePath("/icons");
  revalidatePath("/manage");
  // Icon pages show their neighbours too: refresh them all.
  revalidatePath("/icons/[name]", "page");
}

/**
 * Who may change (or, with `del`, delete) this icon: see canEditIcon and canDeleteIcon.
 * `admin` is false for everyone else, whose changes stay off the public pages.
 */
async function requireIconEditor(id: number, del = false) {
  const user = await requireUser();
  const [row] = await sql`SELECT status, requested_by FROM icons WHERE id = ${id}`;
  if (!row) throw new Error("Icon not found");
  const icon = { requestedBy: row.requested_by, status: row.status };
  if (del ? !canDeleteIcon(user, icon) : !canEditIcon(user, icon))
    throw new Error(del ? "Only an admin can delete this icon" : "You can’t edit this icon");
  return { user, admin: user.role === "admin" };
}

/** Tags added and removed, for the history; nothing when they're the same. */
function tagChanges(before: string[], after: string[]) {
  const added = after.filter((a) => !before.includes(a));
  const removed = before.filter((a) => !after.includes(a));
  return { ...(added.length && { tagsAdded: added }), ...(removed.length && { tagsRemoved: removed }) };
}

async function iconState(id: number) {
  const [row] = await sql`SELECT pixels, pixels_fill, status FROM icons WHERE id = ${id}`;
  return row as { pixels: string; pixels_fill: string | null; status: string } | undefined;
}

/** Live check for the editor: is this slug free, held by an empty request (saving fills it), or used by another icon? */
export async function nameOwner(name: string, except?: number): Promise<"icon" | "request" | null> {
  const n = toSlug(name);
  if (!n) return null;
  if (await findRequest(n, except)) return "request";
  const [row] = await sql`SELECT id FROM icons WHERE name = ${n} AND id IS DISTINCT FROM ${except ?? null}`;
  return row ? "icon" : null;
}

/** Crawlers, previewers and headless browsers: they run the page's script too, but aren't people. */
const BOT = /bot|crawl|spider|slurp|scrap|preview|fetch|headless|lighthouse|inspect|facebookexternalhit|embedly|curl|wget|python|^$/i;

const fromBot = async () => BOT.test((await headers()).get("user-agent") ?? "");

/** Count one view of an icon, in the popup or on its page. Open to everyone; no revalidation, it's only a stat. */
export async function recordView(id: number): Promise<void> {
  if (!Number.isInteger(id) || (await fromBot())) return;
  await sql`UPDATE icons SET views = views + 1 WHERE id = ${id} AND status IN ('new', 'validated')`;
}

/** Count one SVG download of an icon, whatever its style or variant. Open to everyone, like views. */
export async function recordDownload(id: number): Promise<void> {
  if (!Number.isInteger(id) || (await fromBot())) return;
  await sql`UPDATE icons SET downloads = downloads + 1 WHERE id = ${id} AND status IN ('new', 'validated')`;
}

/** Ask for an icon: just a name, to be drawn later. Any signed-in account; the request is kept under its name. */
export async function requestIcon(name: string): Promise<void> {
  const user = await requireUser();
  const n = cleanName(name);
  await assertFreeName(n);
  const [row] = await sql`
    INSERT INTO icons (name, pixels, status, requested_by) VALUES (${n}, ${EMPTY}, 'requested', ${user.id}) RETURNING id
  `;
  await logIconEvent(user.id, { id: row.id as number, name: n }, "request");
  revalidate();
}

export async function createIcon(
  name: string,
  alts: string[],
  pixels: string,
  fill: string | null,
  status: Status,
): Promise<number> {
  const user = await requireAdmin();
  const n = clean(name, pixels, fill, status);
  assertNotPublishing(status);
  const request = await findRequest(n);
  if (!request) await assertFreeName(n);
  const rows = request
    ? await sql`
        UPDATE icons SET alts = ${cleanAlts([...request.alts, ...alts])}, pixels = ${pixels}, pixels_fill = ${fill}, status = ${status}, updated_at = now()
        WHERE id = ${request.id} RETURNING id
      `
    : await sql`
        INSERT INTO icons (name, alts, pixels, pixels_fill, status, requested_by)
        VALUES (${n}, ${cleanAlts(alts)}, ${pixels}, ${fill}, ${status}, ${user.id}) RETURNING id
      `;
  const id = rows[0].id as number;
  await logIconEvent(user.id, { id, name: n }, "create", { status, ...(request && { fromRequest: true }) });
  revalidate();
  return id;
}

export async function updateIcon(
  id: number,
  name: string,
  alts: string[],
  pixels: string,
  fill: string | null,
  status: Status,
): Promise<void> {
  const { user, admin } = await requireIconEditor(id);
  const n = clean(name, pixels, fill, status);
  if (!admin && !isOwnerStatus(status)) throw new Error("An admin marks icons ready: propose it instead");
  const [before] = await sql`SELECT name, alts, pixels, pixels_fill, status FROM icons WHERE id = ${id}`;
  // Renaming onto an empty request replaces it (admins only: someone else's request isn't theirs to take).
  assertNotPublishing(status, before as { status: string });
  const request = admin ? await findRequest(n, id) : undefined;
  if (!request) await assertFreeName(n, id);
  const nextAlts = cleanAlts([...(request?.alts ?? []), ...alts]);
  await sql.transaction([
    sql`DELETE FROM icons WHERE id = ${request?.id ?? null}`,
    sql`
      UPDATE icons SET name = ${n}, alts = ${nextAlts}, pixels = ${pixels}, pixels_fill = ${fill}, status = ${status}, updated_at = now()
      WHERE id = ${id}
    `,
  ]);
  const changes = {
    ...(before.name !== n && { renamedFrom: before.name }),
    ...(before.status !== status && { status: [before.status, status] }),
    ...(before.pixels !== pixels && { regular: true }),
    ...((before.pixels_fill ?? null) !== fill && { fill: true }),
    ...tagChanges(before.alts as string[], nextAlts),
  };
  if (Object.keys(changes).length) await logIconEvent(user.id, { id, name: n }, "update", changes);
  // A requester's icon isn't on any public page yet.
  if (admin) revalidate();
  else revalidatePath("/manage");
}

/**
 * Create a WIP copy of an icon under a free name ("arrow-copy", "arrow-copy-2", …).
 * Takes the editor's current state so unsaved changes are copied too.
 */
export async function duplicateIcon(
  name: string,
  alts: string[],
  pixels: string,
  fill: string | null,
): Promise<string> {
  await requireAdmin();
  const base = `${cleanName(name).replace(/-copy(-\d+)?$/, "")}-copy`;
  const taken = new Set(
    ((await sql`SELECT name FROM icons WHERE name LIKE ${base + "%"}`) as { name: string }[]).map((r) => r.name),
  );
  let copy = base;
  for (let n = 2; taken.has(copy); n++) copy = `${base}-${n}`;
  await createIcon(copy, alts, pixels, fill, pixels === EMPTY ? "requested" : "wip");
  return copy;
}

export async function setIconStatus(id: number, status: Status): Promise<void> {
  const user = await requireAdmin();
  if (!isStatus(status)) throw new Error("Invalid status");
  const before = await iconState(id);
  if (!before) throw new Error("Icon not found");
  assertNotPublishing(status, before);
  if (needsDrawing(status) && !isPublic(status)) assertDrawn(before.pixels, before.pixels_fill);
  const [row] = await sql`UPDATE icons SET status = ${status}, updated_at = now() WHERE id = ${id} RETURNING name`;
  if (before.status !== status) await logIconEvent(user.id, { id, name: row.name as string }, "status", { status: [before.status, status] });
  revalidate();
}

export async function deleteIcon(id: number): Promise<void> {
  const { user, admin } = await requireIconEditor(id, true);
  const [row] = await sql`DELETE FROM icons WHERE id = ${id} RETURNING name, status`;
  if (row) await logIconEvent(user.id, { id, name: row.name as string }, "delete", { status: row.status });
  if (admin) revalidate();
  else revalidatePath("/manage");
}

/** Put the ready icons online and rebuild the kit with them: the only thing that redeploys the site. */
export async function publishKitNow(): Promise<void> {
  const user = await requireAdmin();
  await publishKit(user.id);
  revalidate();
}
