"use client";

import { SessionProvider, useSession } from "next-auth/react";

/** Makes the signed-in account available to client components, fetched from the browser so pages stay static. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}

/** The signed-in account, if any, and whether it may edit (admin). `loading` until the session is known. */
export function useViewer() {
  const { data, status } = useSession();
  const user = data?.accountId ? { ...data.user, id: data.accountId, role: data.role ?? "user" } : null;
  return { user, isAdmin: user?.role === "admin", loading: status === "loading" };
}
