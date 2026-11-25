import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { sql } from "@/lib/db";
import type { Role } from "@/lib/roles";

declare module "next-auth" {
  interface Session {
    /** Our account id (users.id); Auth.js's own `user.id` is a string we don't use. */
    accountId?: number;
    role?: Role;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    uid?: number;
    role?: Role;
  }
}

/**
 * Sign in with Google (AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, AUTH_SECRET). Sessions live in a signed cookie (JWT), so
 * static pages stay static: the header asks /api/auth/session from the browser. Accounts are kept in the `users`
 * table, created on first sign-in. The role in the session is for the UI only: server actions read it from the
 * database (see lib/viewer.ts).
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user }) {
      // `user` is only there on sign-in: create or refresh the account, and remember who it is.
      if (user?.email) {
        const [row] = await sql`
          INSERT INTO users (email, name, image) VALUES (${user.email.toLowerCase()}, ${user.name ?? null}, ${user.image ?? null})
          ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, image = EXCLUDED.image, last_seen_at = now()
          RETURNING id, role
        `;
        token.uid = row.id as number;
        token.role = row.role as Role;
      }
      return token;
    },
    session({ session, token }) {
      if (token.uid) {
        session.accountId = token.uid;
        session.role = token.role ?? "user";
      }
      return session;
    },
  },
});
