/**
 * Account levels. Users request icons; contributors will draw their own (next step); admins edit everything,
 * set statuses and publish the kit. Everyone starts as a user; promote people in the `users` table.
 */
export const ROLES = ["user", "contributor", "admin"] as const;

export type Role = (typeof ROLES)[number];
