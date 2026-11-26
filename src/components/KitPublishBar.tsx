"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { publishKitNow } from "@/app/actions";
import type { KitStatus } from "@/lib/kitPublish";

/** On /manage: what's waiting to go live, and the button that publishes it (validates ready icons, rebuilds the kit). */
export function KitPublishBar({ ready, stale, building }: KitStatus) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (!ready && !stale && !building) return null;

  // What's waiting, as a headline: the ready icons first, then changes to icons already live.
  const headline = ready
    ? `${ready} icon${ready > 1 ? "s" : ""} ready to go live`
    : stale
      ? "Published icons changed"
      : "The kit is being rebuilt";
  const details = ready || stale
    ? [
        ready > 0 && stale && "Published icons changed too.",
        "Publishing puts them online and rebuilds the kit, the npm package and the bundle.",
        building && "A build is already running.",
      ]
        .filter(Boolean)
        .join(" ")
    : "It goes live in a minute or two.";
  const canPublish = ready > 0 || stale;

  const publish = () => {
    setError(null);
    startTransition(async () => {
      try {
        await publishKitNow();
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Publishing failed");
      }
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-5 sm:flex-row sm:items-center sm:gap-5">
      {/* Ready icons are sky-blue in the list: the same dot, pulsing while a build runs. */}
      <span className="relative flex size-3 shrink-0" aria-hidden>
        {(building || pending) && <span className="absolute inset-0 animate-ping rounded-full bg-sky-500 opacity-60" />}
        <span className="relative size-3 rounded-full bg-sky-500" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="font-display text-2xl">{headline}</p>
        <p className="text-sm text-muted">{details}</p>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
      {canPublish && (
        <button className="btn-primary h-10 shrink-0 px-5 whitespace-nowrap" onClick={publish} disabled={pending}>
          {pending ? "Publishing…" : "Publish the kit"}
        </button>
      )}
    </div>
  );
}
