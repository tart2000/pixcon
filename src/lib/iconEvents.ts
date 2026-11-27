import "server-only";
import { sql } from "./db";

/** What can happen to an icon. */
export type IconAction = "request" | "create" | "update" | "status" | "delete" | "publish";

/**
 * Write one line of an icon's history: who did what, with the details that changed. A failed write never blocks
 * the change itself; it's only logged.
 */
export async function logIconEvent(
  userId: number | null,
  icon: { id: number | null; name: string },
  action: IconAction,
  detail: Record<string, unknown> = {},
): Promise<void> {
  try {
    await sql`
      INSERT INTO icon_events (icon_id, icon_name, user_id, action, detail)
      VALUES (${icon.id}, ${icon.name}, ${userId}, ${action}, ${JSON.stringify(detail)}::jsonb)
    `;
  } catch (e) {
    console.error("icon event not logged", e);
  }
}

/** The same action on many icons at once (a kit publish). */
export async function logIconEvents(
  userId: number | null,
  icons: { id: number; name: string }[],
  action: IconAction,
  detail: Record<string, unknown> = {},
): Promise<void> {
  if (!icons.length) return;
  try {
    await sql`
      INSERT INTO icon_events (icon_id, icon_name, user_id, action, detail)
      SELECT id, name, ${userId}, ${action}, ${JSON.stringify(detail)}::jsonb
      FROM unnest(${icons.map((i) => i.id)}::int[], ${icons.map((i) => i.name)}::text[]) AS t(id, name)
    `;
  } catch (e) {
    console.error("icon events not logged", e);
  }
}
