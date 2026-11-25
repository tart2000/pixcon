import { notFound } from "next/navigation";
import { connection } from "next/server";
import { listAlts } from "@/lib/db";
import { Editor } from "@/components/Editor";
import { currentUser } from "@/lib/viewer";

export const metadata = { title: "New icon" };

export default async function NewIconPage() {
  await connection();
  // Admins only: anyone else gets a plain 404.
  if ((await currentUser())?.role !== "admin") notFound();
  return <Editor knownAlts={await listAlts()} />;
}
