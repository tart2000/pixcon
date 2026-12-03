/**
 * Icon workflow: someone requests a name, someone draws it, it's marked ready (or, drawn by someone who isn't an admin,
 * proposed: pending until an admin marks it ready), then publishing the kit makes it new.
 * A later publish turns it validated once a week has passed since its last edit, as the following batch becomes new.
 * New and validated icons are public (site, kit, bundle): they go live together, when the kit is published; new ones
 * get a badge in the library.
 */
export const STATUSES = [
  { id: "requested", label: "Requested", dot: "bg-neutral-400" },
  { id: "wip", label: "WIP", dot: "bg-amber-500" },
  { id: "pending", label: "Pending", dot: "bg-violet-500" },
  { id: "ready", label: "Ready", dot: "bg-sky-500" },
  { id: "new", label: "New", dot: "bg-fuchsia-500" },
  { id: "validated", label: "Validated", dot: "bg-emerald-500" },
] as const;

export type Status = (typeof STATUSES)[number]["id"];

export const isStatus = (s: unknown): s is Status => STATUSES.some((x) => x.id === s);

/** Statuses shown to everyone: the latest batch (new) and the ones before it (validated). */
export const PUBLIC_STATUSES = ["new", "validated"] as const satisfies Status[];
export const isPublic = (s: string) => (PUBLIC_STATUSES as readonly string[]).includes(s);

/** Statuses that need both variants drawn: a proposal, ready, and everything after. */
export const needsDrawing = (s: string) => s === "pending" || s === "ready" || isPublic(s);

/**
 * What someone who requested an icon may set it to while drawing it themselves: up to proposing it (pending). They
 * can still touch it up while it waits; once an admin marks it ready, it's out of their hands.
 */
export const OWNER_STATUSES = ["requested", "wip", "pending"] as const satisfies Status[];
export const isOwnerStatus = (s: string) => (OWNER_STATUSES as readonly string[]).includes(s);

type Viewer = { id: number; role: string } | null | undefined;
type IconRights = { requestedBy: number | null | undefined; status: string };

/** Their own icon, still theirs to draw or touch up (requested, wip or pending). */
const ownsIcon = (viewer: Viewer, icon: IconRights) =>
  !!viewer && icon.requestedBy === viewer.id && isOwnerStatus(icon.status);

/**
 * Admins edit everything. Contributors also draw anyone's icon while it's requested or wip (and propose it);
 * everyone else edits the icons they requested, until an admin marks them ready.
 */
export const canEditIcon = (viewer: Viewer, icon: IconRights) =>
  viewer?.role === "admin" ||
  ownsIcon(viewer, icon) ||
  (viewer?.role === "contributor" && (icon.status === "requested" || icon.status === "wip"));

/** Deleting is narrower than editing: admins, or the icon's own creator while it's theirs. */
export const canDeleteIcon = (viewer: Viewer, icon: IconRights) => viewer?.role === "admin" || ownsIcon(viewer, icon);
