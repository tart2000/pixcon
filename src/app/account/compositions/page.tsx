import { currentUser } from "@/lib/viewer";
import { compositionArt, listCompositions } from "@/lib/compositions";
import { CompositionGrid } from "@/components/CompositionGrid";
import { createComposition } from "./actions";

export const metadata = { title: "Your compositions" };

/** This account's compositions: series of icons to print together, newest edits first. */
export default async function AccountCompositionsPage() {
  // The layout asks signed-out visitors to sign in; it may render alongside this page, so don't throw here.
  const user = await currentUser();
  if (!user) return null;
  const compositions = await listCompositions(user.id);
  const art = await compositionArt(compositions);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">Compositions</h1>
          <p className="text-sm text-muted">Series of 3 to 12 icons in one style, to print together on a T-shirt, a mug or a sticker.</p>
        </div>
        <form action={createComposition}>
          <button className="btn-primary">New composition</button>
        </form>
      </header>

      {compositions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong p-10 text-center text-muted">
          No composition yet. Start one, pick its icons, then send it to the shop.
        </p>
      ) : (
        <CompositionGrid compositions={compositions} art={art} />
      )}
    </div>
  );
}
