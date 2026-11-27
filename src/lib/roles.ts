/**
 * Account levels. Users request icons and draw their own; contributors also draw anyone's requested or wip
 * icons and propose them; admins edit everything,
 * set statuses and publish the kit. Everyone starts as a user; promote people in the `users` table.
 */
export const ROLES = ["user", "contributor", "admin"] as const;

export type Role = (typeof ROLES)[number];
