import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Privacy", "What Pixicons knows about you, why, and how to have it deleted.", "/privacy");

const CONTACT = "hello@pixicons.io";

export default function PrivacyPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="font-display text-5xl">Privacy</h1>
        <p className="text-muted">Last updated on 25 November 2026.</p>
      </header>

      <Section title="Who we are">
        <p>
          Pixicons is run by POC studio, in France. For anything about your data, write to{" "}
          <a href={`mailto:${CONTACT}`} className="text-foreground underline underline-offset-4">
            {CONTACT}
          </a>
          .
        </p>
      </Section>

      <Section title="Browsing and using icons">
        <p>
          You don&apos;t need an account to browse, copy or download icons. We count how many times each icon is opened
          and downloaded, without knowing who did it. Audience statistics come from Vercel Web Analytics, which
          doesn&apos;t use cookies and doesn&apos;t identify you. Your colour choice is only kept in your own browser.
        </p>
      </Section>

      <Section title="Signing in with Google">
        <p>
          To request icons, you sign in with Google. We then receive your name, email address and profile picture from
          Google, and nothing else: no access to your mail, contacts or files. We keep them in your Pixicons account,
          with the icons you requested, so you can follow them and so we know who to tell when they&apos;re drawn.
        </p>
        <p>
          A cookie keeps you signed in. It is needed for the account to work and holds no tracking.
        </p>
      </Section>

      <Section title="Purchases">
        <p>
          When you buy the bundle or a product from the shop, payment goes through Stripe: we never see your card. We
          keep your email address to send your download link and invoice, and for shop orders, the shipping address
          needed to print and deliver it through our printing partner, Printful.
        </p>
      </Section>

      <Section title="Who handles the data">
        <p>
          Only the services that make the site run: Vercel (hosting), Neon (database), Google (sign-in), Stripe
          (payments), Printful (printing and delivery) and Resend (emails). We never sell your data or share it for
          advertising.
        </p>
      </Section>

      <Section title="Your rights">
        <p>
          You can ask to see, correct or delete your data at any time, including your whole account, by writing to{" "}
          <a href={`mailto:${CONTACT}`} className="text-foreground underline underline-offset-4">
            {CONTACT}
          </a>
          . Purchase records are kept as long as accounting law requires. You can also complain to the CNIL, the French
          data protection authority.
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 text-muted">
      <h2 className="font-display text-3xl text-foreground">{title}</h2>
      {children}
    </section>
  );
}
