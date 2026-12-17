import type { Metadata } from "next";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Geist_Mono, Londrina_Solid } from "next/font/google";
import "./globals.css";
import { ThemeSync } from "@/components/ThemeSync";
import { HeaderActions } from "@/components/HeaderActions";
import { AuthProvider } from "@/components/AuthProvider";
import { PixelFade } from "@/components/PixelFade";
import { THEME_SCRIPT } from "@/lib/palette";
import { STYLES } from "@/lib/svg";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Display face for headings and key figures (`font-display`). */
const londrina = Londrina_Solid({
  variable: "--font-londrina",
  weight: "400",
  subsets: ["latin"],
});

const DESCRIPTION = `Free 11×11 pixel icons with personality, in ${STYLES.length} styles. Add one tiny script and drop them straight into your HTML, or grab the SVG.`;

// The share image comes from app/opengraph-image.jpg and app/twitter-image.jpg.
export const metadata: Metadata = {
  metadataBase: new URL("https://www.pixicons.io"),
  title: { default: "Pixicons · Pixel icons with personality", template: "%s · Pixicons" },
  description: DESCRIPTION,
  applicationName: "Pixicons",
  keywords: ["pixel icons", "icon library", "free icons", "SVG icons", "pixel art", "icon font", "11x11"],
  authors: [{ name: "POC studio", url: "https://pocstudio.fr" }],
  creator: "POC studio",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Pixicons",
    url: "/",
    title: "Pixicons · Pixel icons with personality",
    description: DESCRIPTION,
    locale: "en",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pixicons · Pixel icons with personality",
    description: DESCRIPTION,
  },
};

/** Header links: inline from `sm` up (the logo stands for Home), in the burger menu below. Admins also get Manage. */
const NAV = [
  { href: "/", label: "Home" },
  { href: "/icons", label: "Icons" },
  { href: "/how-to", label: "How to" },
  { href: "/shop", label: "Shop" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${londrina.variable} h-full antialiased`}
      // The theme script sets the picked colour on <html> before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <AuthProvider>
        <ThemeSync />
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 shadow-[0_3px_0_0_var(--edge)] backdrop-blur">
          <div className="flex h-14 items-center justify-between px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2 font-display text-xl">
              <Logo />
              Pixicons
            </Link>
            <nav className="flex items-center gap-1">
              {NAV.filter((l) => l.href !== "/").map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="hidden rounded-md px-3 py-1.5 text-sm text-muted transition-colors hover:text-foreground sm:block"
                >
                  {l.label}
                </Link>
              ))}
              <HeaderActions links={NAV} />
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        <PixelFade />
        {/* Inverted: the main colour as background. */}
        <footer className="bg-foreground text-on-foreground">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-center px-4 text-sm sm:px-6">
            <p className="text-on-foreground/75">
              A project by{" "}
              <a
                href="https://pocstudio.fr"
                target="_blank"
                rel="noopener"
                className="font-semibold text-on-foreground underline underline-offset-4 hover:opacity-80"
              >
                POC studio
              </a>
              {" · "}
              <Link href="/styles" className="underline underline-offset-4 hover:opacity-80">
                Styles
              </Link>
              {" · "}
              <Link href="/tags" className="underline underline-offset-4 hover:opacity-80">
                Tags
              </Link>
              {" · "}
              <Link href="/terms" className="underline underline-offset-4 hover:opacity-80">
                Terms of sale
              </Link>
              {" · "}
              <Link href="/privacy" className="underline underline-offset-4 hover:opacity-80">
                Privacy
              </Link>
            </p>
          </div>
        </footer>
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}

function Logo() {
  return (
    // The theme's marker colour printed slightly offset behind it, like a two-ink print (nothing in the default theme).
    <svg width="32" height="32" viewBox="0 0 120 120" fill="currentColor" aria-hidden>
      <path d={LOGO} transform="translate(10 10)" style={{ fill: "var(--highlight)" }} />
      <path d={LOGO} />
    </svg>
  );
}

const LOGO = "M10 0h70v10h-70zM10 10h80v10h-80zM10 20h30v10h-30zM50 20h10v10h-10zM70 20h30v10h-30zM10 30h30v10h-30zM50 30h10v10h-10zM70 30h30v10h-30zM10 40h90v10h-90zM10 50h20v10h-20zM40 50h30v10h-30zM80 50h20v10h-20zM10 60h30v10h-30zM70 60h30v10h-30zM10 70h80v10h-80zM10 80h70v10h-70zM10 90h40v10h-40zM10 100h40v10h-40z";
