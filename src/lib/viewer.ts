import "server-only";
import { cache } from "react";
import { auth } from "@/auth";
import { sql } from "./db";
import type { Role } from "./roles";

export type Viewer = { id: number; email: string; role: Role };

/**
 * Who's making this request, read from the database (not the session cookie) so a role change applies at once.
 * Null when signed out. Cached for the request.
 */
export const currentUser = cache(async (): Promise<Viewer | null> => {
  const session = await auth();
  const id = session?.accountId;
  if (!id) return null;
  const [row] = await sql`SELECT id, email, role FROM users WHERE id = ${id}`;
  return (row as Viewer | undefined) ?? null;
});

export async function requireUser(): Promise<Viewer> {
  const user = await currentUser();
  if (!user) throw new Error("Sign in with Google first");
  return user;
}

export async function requireAdmin(): Promise<Viewer> {
  const user = await currentUser();
  if (user?.role !== "admin") throw new Error("Only admins can do that");
  return user;
}
