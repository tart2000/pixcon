"use client";

/** Vercel-style segmented control; hovers like `.btn` (stronger border, tinted option). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  /** A disabled option stays in place, struck through, and can't be picked. */
  options: readonly { id: T; label: string; disabled?: boolean }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div
      className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md border border-border bg-background p-[3px] transition-colors hover:border-border-strong"
      role="radiogroup"
      aria-label={label}
    >
      {options.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={value === o.id}
          disabled={o.disabled}
          onClick={() => onChange(o.id)}
          className={`h-7 shrink-0 rounded px-2.5 text-sm transition-colors ${
            value === o.id
              ? "bg-accent text-on-accent"
              : o.disabled
                ? "cursor-not-allowed text-muted/50 line-through"
                : "text-muted hover:bg-subtle hover:text-foreground"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
