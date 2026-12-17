import Link from "next/link";
import Script from "next/script";
import { CodeBlock } from "@/components/CodeBlock";
import { CopyMarkdownButton } from "@/components/CopyMarkdownButton";
import { GRID_CLASS, KIT_SCRIPT, KIT_URL } from "@/lib/kit";
import { kitSizeKB } from "@/lib/kitSize";
import { pageMeta } from "@/lib/meta";
import { VARIANTS } from "@/lib/pixels";
import { STYLES } from "@/lib/svg";

export const metadata = pageMeta(
  "How to",
  "Add the Pixicons script to your page and write icons as plain HTML, or download them as SVG files.",
  "/how-to",
);

const DEMO = "heart";

export default function GettingStartedPage() {
  const kb = kitSizeKB();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-12">
      {/* Loads the real kit so the examples below are drawn by it. */}
      <Script src="/kit/pixicons.js" />

      <header className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-display text-5xl">How to</h1>
          <CopyMarkdownButton markdown={howToMarkdown(kb)} className="mt-2" />
        </div>
        <p className="text-lg text-muted">
          Pixicons ships as one small script{kb ? ` (${kb} KB)` : ""} with every icon included. Add it once, then write
          icons as plain HTML.
        </p>
      </header>

      <Step n={1} title="Add the script">
        <p className="text-muted">Pick one of the two ways to load the kit. Either way, it&apos;s the same script.</p>

        <h3 className="mt-2 font-semibold">From the CDN (jsDelivr)</h3>
        <p className="text-muted">
          The simplest: paste this line in the <code className="font-mono text-foreground">&lt;head&gt;</code> of your
          page. Nothing to install, and <code className="font-mono text-foreground">@latest</code> always serves the
          newest icons, so you never have to change it.
        </p>
        <CodeBlock code={KIT_SCRIPT} />

        <h3 className="mt-2 font-semibold">With npm</h3>
        <p className="text-muted">
          For projects with a bundler (Vite, webpack, Next.js…). Install the{" "}
          <a href="https://www.npmjs.com/package/pixiconsio" className="text-foreground underline underline-offset-4">
            pixiconsio
          </a>{" "}
          package:
        </p>
        <CodeBlock code="npm install pixiconsio" />
        <p className="text-muted">Then import it once, in your app&apos;s entry file:</p>
        <CodeBlock code={`import "pixiconsio";`} />
        <p className="text-muted">
          The installed version doesn&apos;t change on its own: run{" "}
          <code className="font-mono text-foreground">npm update pixiconsio</code> to get new icons. Page-wide defaults
          (below) only work with the script tag.
        </p>
      </Step>

      <Step n={2} title="Write an icon">
        <p className="text-muted">
          Use an <code className="font-mono text-foreground">&lt;i&gt;</code> with the{" "}
          <code className="font-mono text-foreground">px</code> class, the icon name, a style and a variant. Find names in{" "}
          <Link href="/icons" className="text-foreground underline underline-offset-4">
            the library
          </Link>
          ; each icon&apos;s popup gives you the exact HTML.
        </p>
        <CodeBlock code={`<i class="px px-${DEMO} px-blob px-fill"></i>`} />
        <div className="flex items-center gap-6 rounded-lg border border-border bg-background p-6 text-5xl">
          <i className="px px-heart px-blob px-fill" />
          <i className="px px-ghost px-liquid px-regular" />
          <i className="px px-cat px-pixel px-fill" />
          <i className="px px-ufo px-liquid-blob px-regular" />
        </div>
      </Step>

      <Step n={3} title="Pick a style and a variant">
        <div className="overflow-hidden rounded-lg border border-border bg-background">
          <table className="w-full text-left text-sm">
            <thead className="bg-foreground text-on-foreground/75">
              <tr>
                <th className="px-4 py-2 font-normal">Class</th>
                <th className="px-4 py-2 font-normal">Regular</th>
                <th className="px-4 py-2 font-normal">Fill</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {STYLES.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-mono">px-{s.id}</td>
                  {VARIANTS.map((v) => (
                    <td key={v.id} className="px-4 py-3 text-3xl">
                      <i className={`px px-${DEMO} px-${s.id} px-${v.id}`} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-muted">
          Variants are <code className="font-mono text-foreground">px-regular</code> and{" "}
          <code className="font-mono text-foreground">px-fill</code>. Leave them out and you get{" "}
          <code className="font-mono text-foreground">px-pixel</code> and{" "}
          <code className="font-mono text-foreground">px-regular</code>, or set your own defaults for the whole page:
        </p>
        <CodeBlock code={`<script src="${KIT_URL}" data-style="blob" data-variant="fill"></script>`} />
        <p className="text-muted">
          Add <code className="font-mono text-foreground">px-{GRID_CLASS}</code> to show the grid behind an icon, drawn
          in the spirit of its style (lines, dots, empty studs…), or{" "}
          <code className="font-mono text-foreground">data-grid=&quot;true&quot;</code> on the script for every icon.
        </p>
        {/* Big enough to see the grid, which is drawn faintly and finely. */}
        <div className="grid grid-cols-2 justify-items-center gap-6 rounded-lg border border-border bg-background p-6 text-[112px] sm:grid-cols-4">
          <i className={`px px-${DEMO} px-pixel px-regular px-${GRID_CLASS}`} />
          <i className={`px px-${DEMO} px-halftone px-fill px-${GRID_CLASS}`} />
          <i className={`px px-${DEMO} px-studs px-regular px-${GRID_CLASS}`} />
          <i className={`px px-${DEMO} px-quirky px-regular px-${GRID_CLASS}`} />
        </div>
      </Step>

      <Step n={4} title="Size and colour">
        <p className="text-muted">
          Icons are 1em square and use the current text colour, so style them like text.
        </p>
        <CodeBlock code={`<span style="font-size: 32px; color: crimson">\n  <i class="px px-${DEMO} px-liquid px-fill"></i>\n</span>`} />
        <div className="flex items-end gap-6 rounded-lg border border-border bg-background p-6">
          {[16, 24, 32, 48, 64].map((size) => (
            <span key={size} style={{ fontSize: size }}>
              <i className={`px px-${DEMO} px-liquid px-fill`} />
            </span>
          ))}
        </div>
        <p className="text-muted">
          Icons added later (React, Vue, AJAX…) are drawn automatically, and changing a class redraws the icon.
        </p>
      </Step>

      <Step n={5} title="Rather have SVG files?">
        <p className="text-muted">
          No script needed. Open any icon in{" "}
          <Link href="/icons" className="text-foreground underline underline-offset-4">
            the library
          </Link>
          , pick a variant, a style and a colour, then copy the SVG or download it. Paste it into your code, Figma or any
          design tool.
        </p>
      </Step>
    </div>
  );
}

const SITE = "https://www.pixicons.io";

/** The page above, written out as Markdown for the "Copy as Markdown" button. Keep it in step with the JSX. */
function howToMarkdown(kb: number | null | undefined): string {
  const fence = (lang: string, code: string) => "```" + lang + "\n" + code + "\n```";
  const styleRows = STYLES.map((s) => `| \`px-${s.id}\` | ${s.label} |`).join("\n");
  return [
    "# How to",
    `Pixicons ships as one small script${kb ? ` (${kb} KB)` : ""} with every icon included. Add it once, then write icons as plain HTML.`,
    "## 01 Add the script",
    "Pick one of the two ways to load the kit. Either way, it's the same script.",
    "### From the CDN (jsDelivr)",
    "The simplest: paste this line in the `<head>` of your page. Nothing to install, and `@latest` always serves the newest icons, so you never have to change it.",
    fence("html", KIT_SCRIPT),
    "### With npm",
    "For projects with a bundler (Vite, webpack, Next.js…). Install the [pixiconsio](https://www.npmjs.com/package/pixiconsio) package:",
    fence("sh", "npm install pixiconsio"),
    "Then import it once, in your app's entry file:",
    fence("js", `import "pixiconsio";`),
    "The installed version doesn't change on its own: run `npm update pixiconsio` to get new icons. Page-wide defaults (below) only work with the script tag.",
    "## 02 Write an icon",
    `Use an \`<i>\` with the \`px\` class, the icon name, a style and a variant. Find names in [the library](${SITE}/icons); each icon's popup gives you the exact HTML.`,
    fence("html", `<i class="px px-${DEMO} px-blob px-fill"></i>`),
    "## 03 Pick a style and a variant",
    `Styles:\n\n| Class | Style |\n| --- | --- |\n${styleRows}`,
    `Variants are ${VARIANTS.map((v) => `\`px-${v.id}\``).join(" and ")}. Leave them out and you get \`px-pixel\` and \`px-regular\`, or set your own defaults for the whole page:`,
    fence("html", `<script src="${KIT_URL}" data-style="blob" data-variant="fill"></script>`),
    `Add \`px-${GRID_CLASS}\` to show the grid behind an icon, drawn in the spirit of its style (lines, dots, empty studs…), or \`data-grid="true"\` on the script for every icon.`,
    "## 04 Size and colour",
    "Icons are 1em square and use the current text colour, so style them like text.",
    fence("html", `<span style="font-size: 32px; color: crimson">\n  <i class="px px-${DEMO} px-liquid px-fill"></i>\n</span>`),
    "Icons added later (React, Vue, AJAX…) are drawn automatically, and changing a class redraws the icon.",
    "## 05 Rather have SVG files?",
    `No script needed. Open any icon in [the library](${SITE}/icons), pick a variant, a style and a colour, then copy the SVG or download it. Paste it into your code, Figma or any design tool.`,
  ].join("\n\n") + "\n";
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-baseline gap-3 font-display text-3xl">
        <span className="font-mono text-base text-muted">0{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
