import type { Metadata } from "next";
import Link from "next/link";
import { StripRecoveryUrl } from "@/components/villagefront/StripRecoveryUrl";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "VillageFront account recovery | CatchZone",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false, noarchive: true } },
};

export default function VillageFrontRecoveryFallback() {
  return (
    <main className="pt-32 pb-24">
      <StripRecoveryUrl />
      <div className="shell max-w-2xl">
        <p className="mono text-xs uppercase tracking-[0.22em] text-accent-cyan">Account recovery</p>
        <h1 className="mt-3 font-display text-3xl font-bold text-ink md:text-5xl">Continue recovery in the official app.</h1>
        <p className="mt-5 text-sm leading-relaxed text-ink-muted">
          This browser fallback does not collect passwords, recovery codes or session tokens and cannot complete sign-in. Return to the official VillageFront app and follow its recovery instructions. If your recovery link has expired, request a new recovery email in the app. Do not share a recovery link or code with anyone.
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
