import { compositionArt, listCompositions } from "@/lib/compositions";
import { CompositionGrid } from "@/components/CompositionGrid";

export const metadata = { title: "Compositions · Admin" };

/** Everyone's compositions, to see what people make: newest edits first, with their author. */
export default async function CompositionsPage() {
  const compositions = await listCompositions();
  const art = await compositionArt(compositions);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-4xl">Compositions</h1>
        <p className="text-sm text-muted">
          Everyone’s series of icons. Each account makes and edits its own from its account page; admins can open any.
        </p>
      </header>

      {compositions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong p-10 text-center text-muted">No composition yet.</p>
      ) : (
        <CompositionGrid compositions={compositions} art={art} showAuthor />
      )}
    </div>
  );
}
