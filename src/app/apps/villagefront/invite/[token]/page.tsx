import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "VillageFront invitation | CatchZone",
  robots: { index: false, follow: false, noarchive: true, googleBot: { index: false, follow: false, noarchive: true } },
};

export default function VillageFrontInviteFallback() {
  return (
    <main className="pt-32 pb-24">
      <div className="shell max-w-2xl">
        <p className="mono text-xs uppercase tracking-[0.22em] text-accent-cyan">VillageFront invitation</p>
        <h1 className="mt-3 font-display text-3xl font-bold text-ink md:text-5xl">Open this invitation in VillageFront.</h1>
        <p className="mt-5 text-sm leading-relaxed text-ink-muted">
          This browser page cannot accept an invitation or sign you in. Return to the official VillageFront app or ask the person who invited you for help. For your safety, this page will not ask for a password or sign-in code and will not forward credentials to an app.
        </p>
        <div className="mt-8 flex flex-wrap gap-5 text-sm">
          <Link className="text-accent-cyan underline underline-offset-4" href="/work/villagefront">VillageFront overview</Link>
          <Link className="text-accent-cyan underline underline-offset-4" href="/apps/villagefront/support">Support</Link>
          <Link className="text-accent-cyan underline underline-offset-4" href="/apps/villagefront/privacy">Privacy</Link>
        </div>
      </div>
    </main>
  );
}
