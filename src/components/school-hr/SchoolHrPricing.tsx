import { COMPARISON, MODULES, OPTIONAL_MODULES_NOTE, PACKAGES } from "@/data/schoolHr";
import { HrInterestLink } from "@/components/school-hr/HrInterestLink";
import { SchoolHrCalculator } from "@/components/school-hr/SchoolHrCalculator";
import { SCHOOL_HR_ONBOARDING_FROM, SCHOOL_HR_TAILORED_NOTE } from "@/lib/schoolHrPricing";
import { formatGBP } from "@/data/pricing";
import { btnPrimary, btnSecondary } from "@/components/school-hr/ui";
import { AccordionGroup } from "@/components/ui/AccordionGroup";

function Tick({ on, label }: { on: boolean; label: string }) {
  return on ? (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent-cyan/15 text-[12px] text-accent-cyan">
      <span aria-hidden="true">✓</span>
      <span className="sr-only">Included in {label}</span>
    </span>
  ) : (
    <span className="inline-flex h-6 w-6 items-center justify-center text-ink-faint">
      <span aria-hidden="true">—</span>
      <span className="sr-only">Not included in {label}</span>
    </span>
  );
}

const chevron = (
  <svg viewBox="0 0 12 12" className="h-3.5 w-3.5 transition-transform duration-300 group-open:rotate-180" aria-hidden="true">
    <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * School HR licences (per employee, billed annually, with a minimum annual
 * fee), the shared licence calculator, what the licence covers, the
 * comparison and the optional-module catalogue (both expanders start collapsed).
 */
export function SchoolHrPricing() {
  const optional = MODULES.filter((m) => m.tier === "optional");
  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-2">
        {PACKAGES.map((p) => {
          const highlight = p.id === "essentials";
          return (
            <article
              key={p.id}
              aria-labelledby={`pkg-${p.id}`}
              className={`relative flex flex-col overflow-hidden rounded-[1.75rem] border p-6 sm:p-8 ${
                highlight
                  ? "border-accent-cyan/40 bg-surface-raised shadow-[0_40px_90px_-50px_rgb(var(--accent-cyan-rgb)/0.55)]"
                  : "border-white/10 bg-surface"
              }`}
            >
              {highlight && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-40"
                  style={{ background: "radial-gradient(70% 100% at 30% 0%, rgb(var(--accent-cyan-rgb) / 0.14), transparent 70%)" }}
                  aria-hidden="true"
                />
              )}
              <div className="relative flex items-center justify-between gap-3">
                <h3 id={`pkg-${p.id}`} className="font-display text-2xl font-bold text-ink">
                  {p.name}
                </h3>
                <span
                  className={`mono rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] ${
                    highlight ? "bg-accent-cyan text-void" : "border border-white/15 text-ink-muted"
                  }`}
                >
                  {p.note}
                </span>
              </div>
              <p className="relative mt-5 flex items-baseline gap-2">
                <span className="text-sm text-ink-muted">From</span>
                <span className="font-display text-5xl font-bold tracking-tight text-ink">{p.price}</span>
                <span className="text-sm text-ink-muted">{p.period}</span>
              </p>
              <p className="relative mt-2 text-sm text-ink-muted">{p.billing}</p>
              <p className="relative mt-5 text-base leading-relaxed text-ink">{p.positioning}</p>
              <div className="relative mt-6 border-t border-white/[0.08] pt-6">
                {p.inherits && <p className="mb-3 text-sm font-semibold text-ink">{p.inherits}</p>}
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-ink">
                      <span className="mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent-cyan/15 text-[9px] text-accent-cyan" aria-hidden="true">
                        ✓
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                {p.id === "essentials" && (
                  <p className="mt-5 text-xs leading-relaxed text-ink-faint">
                    Sign-in, access controls and basic security are part of delivering the product — not separately
                    charged features.
                  </p>
                )}
              </div>
              <div className="relative mt-auto flex flex-wrap gap-3 pt-8">
                <HrInterestLink interest={p.id} className={highlight ? btnPrimary : btnSecondary}>
                  Discuss {p.name}
                </HrInterestLink>
                <HrInterestLink interest={p.id} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-accent-cyan hover:text-ink">
                  Book a demonstration <span aria-hidden="true" className="ml-1">→</span>
                </HrInterestLink>
              </div>
            </article>
          );
        })}
      </div>

      {/* Licence calculator — the same maths as /pricing, CatchZone Connect and the enquiry email */}
      <div className="mt-5">
        <SchoolHrCalculator />
      </div>

      {/* What the licence covers */}
      <div className="mt-5 grid gap-5 rounded-[1.75rem] border border-white/10 bg-white/[0.02] p-6 sm:p-8 md:grid-cols-3">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">Every annual licence includes</h3>
          <ul className="mt-3 grid gap-2 text-sm text-ink-muted">
            {["Hosting", "Routine maintenance", "Standard software updates", "Backups", "A defined level of support"].map((x) => (
              <li key={x} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan" aria-hidden="true" />
                {x}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg font-bold text-ink">Onboarding and extras</h3>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Basic onboarding from {formatGBP(SCHOOL_HR_ONBOARDING_FROM)}, invoiced separately. Significant data migration,
            bespoke development, additional training and special integration work are quoted separately. Final pricing,
            feature availability and timescales are confirmed in your school’s agreed scope before any commitment.
          </p>
        </div>
        <div>
          <h3 className="font-display text-lg font-bold text-ink">Trusts and switching schools</h3>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">{SCHOOL_HR_TAILORED_NOTE}</p>
          <HrInterestLink interest="trust" className="mt-3 inline-flex min-h-[44px] items-center text-sm font-semibold text-accent-cyan hover:text-ink">
            Discuss your arrangements <span aria-hidden="true" className="ml-1">→</span>
          </HrInterestLink>
        </div>
      </div>

      <AccordionGroup name="school-hr-packages">
        {/* Comparison */}
        <details className="group mt-5 overflow-hidden rounded-[1.75rem] border border-white/10 bg-surface">
          <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 sm:px-8 [&::-webkit-details-marker]:hidden">
            <span className="font-display text-lg font-bold text-ink">Compare Essentials and Standard</span>
            <span className="flex items-center gap-2 text-sm font-semibold text-accent-cyan">
              <span className="group-open:hidden">Show comparison</span>
              <span className="hidden group-open:inline">Hide comparison</span>
              {chevron}
            </span>
          </summary>
          <div className="overflow-x-auto border-t border-white/[0.08] px-2 pb-4 sm:px-4" tabIndex={0} role="region" aria-label="Package comparison">
            <table className="w-full min-w-[480px] text-left text-sm">
              <caption className="sr-only">Feature comparison of the Essentials and Standard packages</caption>
              <thead>
                <tr className="text-xs text-ink-faint">
                  <th scope="col" className="px-4 py-3 font-medium">Feature</th>
                  <th scope="col" className="w-28 px-4 py-3 text-center font-medium">Essentials</th>
                  <th scope="col" className="w-28 px-4 py-3 text-center font-medium">Standard</th>
                </tr>
              </thead>
              {COMPARISON.map((g) => (
                <tbody key={g.group}>
                  <tr>
                    <th colSpan={3} scope="colgroup" className="mono px-4 pb-2 pt-5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-accent-cyan">
                      {g.group}
                    </th>
                  </tr>
                  {g.rows.map((r) => (
                    <tr key={r.feature} className="border-t border-white/[0.05]">
                      <th scope="row" className="px-4 py-2.5 font-normal text-ink">
                        {r.feature}
                      </th>
                      <td className="px-4 py-2.5 text-center">
                        <Tick on={r.essentials} label="Essentials" />
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Tick on={r.standard} label="Standard" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </details>

        {/* Optional modules catalogue */}
        <details className="group mt-5 overflow-hidden rounded-[1.75rem] border border-white/10 bg-surface">
          <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 sm:px-8 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="block font-display text-lg font-bold text-ink">Optional modules</span>
              <span className="block text-xs text-ink-faint">Scoped and quoted individually</span>
            </span>
            <span className="flex shrink-0 items-center gap-2 text-sm font-semibold text-accent-cyan">
              <span className="hidden sm:inline">{optional.length} modules</span>
              {chevron}
            </span>
          </summary>
          <ul className="grid gap-px border-t border-white/[0.08] bg-white/[0.06] sm:grid-cols-2">
            {optional.map((m) => (
              <li key={m.id} className="bg-surface px-6 py-4 sm:px-8">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-ink">{m.name}</p>
                  <span className="mono shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    {m.status}
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">{m.summary}</p>
                {m.note && <p className="mt-2 text-xs leading-relaxed text-ink-faint">{m.note}</p>}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-6 py-4 sm:px-8">
            <p className="max-w-xl text-xs leading-relaxed text-ink-faint">{OPTIONAL_MODULES_NOTE}</p>
            <HrInterestLink interest="optional" className={btnSecondary}>
              Discuss optional modules
            </HrInterestLink>
          </div>
        </details>
      </AccordionGroup>
    </div>
  );
}
