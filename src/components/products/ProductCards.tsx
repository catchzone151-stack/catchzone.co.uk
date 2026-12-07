import Link from "next/link";
import { ProductLogo } from "@/components/brand/ProductLogo";
import { VoiceWaveform } from "@/components/voice/VoiceWaveform";
import { SchoolHrMiniFlow } from "@/components/products/SchoolHrMiniFlow";
import { Reveal } from "@/components/ui/Reveal";
import { formatGBP } from "@/data/pricing";
import { SCHOOL_HR_PLANS } from "@/lib/schoolHrPricing";

/**
 * Compact two-product summary used on the Services page and (with
 * `commercial`) the homepage Specialist Products section, where each card
 * adds its pricing basis and a direct next step.
 */
export function ProductCards({ headingLevel = 3, commercial = false }: { headingLevel?: 2 | 3; commercial?: boolean }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="product-contrast grid gap-5 lg:grid-cols-2">
      <Reveal className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-surface p-6 transition-colors hover:border-accent-cyan/30 sm:p-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{ background: "radial-gradient(60% 50% at 85% 0%, rgb(var(--accent-iris-rgb) / 0.12), transparent 70%)" }}
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <ProductLogo product="voice" size="small" className="h-auto w-[200px] sm:w-[230px]" />
          <span className="mono shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-ink-muted">
            Voice translation
          </span>
        </div>
        <div className="relative mt-6 h-16 overflow-hidden rounded-2xl border border-white/[0.06] bg-void/60">
          <VoiceWaveform idleAmplitude={0.16} className="h-full w-full" />
        </div>
        <H className="relative mt-6 font-display text-xl font-bold text-ink">
          {commercial ? "Your advisers. Any supported language. One conversation." : "Live two-way voice translation"}
        </H>
        <p className="relative mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
          Two people speak their own languages; each side is recognised, translated and spoken back with live
          captions while the conversation flows.
        </p>
        {commercial && (
          <p className="mono relative mt-4 text-[11px] uppercase tracking-[0.16em] text-ink-faint">
            Live demonstration · paid pilot · tailored quotation
          </p>
        )}
        <div className="relative mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-6">
          <Link
            href="/voice"
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-cyan transition-colors hover:text-ink"
          >
            Explore CatchZone Voice <span aria-hidden="true">→</span>
          </Link>
          {commercial && (
            <Link
              href="/voice/business#voice-contact"
              className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
            >
              For contact centres <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </Reveal>

      <Reveal
        delay={0.06}
        className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-surface p-6 transition-colors hover:border-accent-cyan/30 sm:p-8"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{ background: "radial-gradient(60% 50% at 85% 0%, rgb(var(--accent-cyan-rgb) / 0.12), transparent 70%)" }}
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <ProductLogo product="school-hr" className="-my-2 h-[84px] w-auto sm:h-[92px]" />
          <span className="mono shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-ink-muted">
            School HR software
          </span>
        </div>
        <SchoolHrMiniFlow className="relative mt-4" />
        <H className="relative mt-6 font-display text-xl font-bold text-ink">
          {commercial ? "Less paperwork. More time for your school." : "Staff self-service and HR workflows for schools"}
        </H>
        <p className="relative mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
          Additional hours, leave, TOIL and return-to-work forms, routed to the right approver and kept on record in
          one straightforward platform.
        </p>
        {commercial && (
          <p className="mono relative mt-4 text-[11px] uppercase tracking-[0.16em] text-ink-faint">
            From {formatGBP(SCHOOL_HR_PLANS.essentials.perEmployeeMonthly)} per employee / month · billed annually
          </p>
        )}
        <div className="relative mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-6">
          <Link
            href="/school-hr"
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-cyan transition-colors hover:text-ink"
          >
            Explore CatchZone School HR <span aria-hidden="true">→</span>
          </Link>
          {commercial && (
            <Link
              href="/school-hr#school-hr-calculator"
              className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
            >
              Calculate your licence <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </Reveal>
    </div>
  );
}
