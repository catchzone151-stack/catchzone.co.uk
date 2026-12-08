"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  HEADCOUNT_MESSAGES,
  SCHOOL_HR_LARGE_STAFF,
  SCHOOL_HR_ONBOARDING_FROM,
  SCHOOL_HR_PLAN_IDS,
  SCHOOL_HR_PLANS,
  SCHOOL_HR_SLIDER_MAX,
  SCHOOL_HR_SLIDER_MIN,
  SCHOOL_HR_TAILORED_NOTE,
  parseHeadcount,
  schoolHrQuote,
  type SchoolHrPlanId,
} from "@/lib/schoolHrPricing";
import { formatGBP, VAT_STATEMENT } from "@/data/pricing";

/** Fired on /school-hr so the enquiry form picks up the calculator's selection in place. */
export const HR_QUOTE_EVENT = "cz-hr-quote";
export interface HrQuoteDetail {
  plan: SchoolHrPlanId;
  staff: number;
}

const DEFAULT_STAFF = 80;

/**
 * School HR licence calculator — one shared component on /school-hr and
 * /pricing, using the same maths as CatchZone Connect and the enquiry email
 * (`src/lib/schoolHrPricing.ts`). Precise number entry plus an accessible
 * slider; both plans compared side by side; onboarding shown separately.
 * Only the plan and headcount are ever carried forward — no personal data.
 */
export function SchoolHrCalculator({
  variant = "full",
  initialStaff,
  onRequestQuote,
}: {
  /** "panel" is the narrow version inside CatchZone Connect. */
  variant?: "full" | "compact" | "panel";
  initialStaff?: number;
  /** Panel only: hand the selection back to Connect's own enquiry form. */
  onRequestQuote?: (detail: HrQuoteDetail) => void;
}) {
  const uid = useId();
  const pathname = usePathname();
  const [raw, setRaw] = useState(String(initialStaff ?? DEFAULT_STAFF));
  const [plan, setPlan] = useState<SchoolHrPlanId>("essentials");
  const parsed = useMemo(() => parseHeadcount(raw), [raw]);
  const staff = parsed.ok ? parsed.value : null;
  const quotes = staff ? SCHOOL_HR_PLAN_IDS.map((id) => schoolHrQuote(id, staff)) : null;
  const selected = quotes?.find((q) => q.plan.id === plan) ?? null;
  const sliderValue = staff ? Math.min(Math.max(staff, SCHOOL_HR_SLIDER_MIN), SCHOOL_HR_SLIDER_MAX) : DEFAULT_STAFF;
  const onSchoolHrPage = pathname === "/school-hr";

  // Screen-reader summary of the result, settled briefly so dragging the
  // slider announces the final figures rather than every step.
  const summary = quotes
    ? `${staff} staff: ${quotes.map((q) => `${q.plan.name} ${formatGBP(q.annual)} a year`).join(", ")}, plus onboarding from ${formatGBP(SCHOOL_HR_ONBOARDING_FROM)}.`
    : "";
  const [announced, setAnnounced] = useState(summary); // initial figures are visible; announce changes only
  useEffect(() => {
    const t = window.setTimeout(() => setAnnounced(summary), 700);
    return () => window.clearTimeout(t);
  }, [summary]);
  const quoteHref = staff
    ? `/school-hr?interest=${plan}&staff=${staff}#school-hr-contact`
    : "/school-hr#school-hr-contact";

  function requestQuote(e: React.MouseEvent<HTMLAnchorElement>) {
    if (onRequestQuote && staff) {
      e.preventDefault();
      onRequestQuote({ plan, staff });
      return;
    }
    if (!onSchoolHrPage || !staff) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent<HrQuoteDetail>(HR_QUOTE_EVENT, { detail: { plan, staff } }));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("school-hr-contact")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `?interest=${plan}&staff=${staff}#school-hr-contact`);
  }

  const inputId = `${uid}-staff`;
  const sliderId = `${uid}-slider`;
  const msgId = `${uid}-msg`;
  const compact = variant === "compact";
  const panel = variant === "panel";
  // The panel version lives in a ~350px conversation, whatever the viewport width.
  const pc = (wide: string, narrow: string) => (panel ? narrow : wide);

  return (
    <section
      id={panel ? undefined : compact ? "school-hr-pricing-calculator" : "school-hr-calculator"}
      aria-labelledby={`${uid}-title`}
      className={pc("scroll-mt-28 rounded-3xl border border-line bg-surface p-6 sm:p-8", "rounded-2xl border border-line bg-surface p-4")}
    >
      <div className={pc("flex flex-col justify-between gap-2 sm:flex-row sm:items-end", "flex flex-col gap-1")}>
        <div>
          <p className="mono text-[11px] uppercase tracking-[0.2em] text-accent-cyan">Licence calculator</p>
          <h3 id={`${uid}-title`} className={pc("mt-2 font-display text-xl font-bold text-ink md:text-2xl", "mt-1 font-display text-base font-bold text-ink")}>
            What would School HR cost your school?
          </h3>
        </div>
        <p className="text-xs text-ink-faint">Published list prices · billed annually</p>
      </div>

      {/* Staff number */}
      <div className={pc("mt-6 grid gap-5 md:grid-cols-[minmax(0,220px)_1fr] md:items-end", "mt-4 grid gap-3")}>
        <div>
          <label htmlFor={inputId} className="mono text-xs uppercase tracking-wider text-ink-faint">
            Number of staff
          </label>
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            aria-invalid={!parsed.ok}
            aria-describedby={msgId}
            className={`mt-2 w-full rounded-xl border bg-void font-display font-bold text-ink outline-none focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30 ${pc("px-4 py-3 text-2xl", "px-3 py-2 text-xl")} ${parsed.ok ? "border-line" : "border-red-400/60"}`}
          />
        </div>
        <div>
          <label htmlFor={sliderId} className="sr-only">
            Number of staff (slider, {SCHOOL_HR_SLIDER_MIN} to {SCHOOL_HR_SLIDER_MAX})
          </label>
          <input
            id={sliderId}
            type="range"
            min={SCHOOL_HR_SLIDER_MIN}
            max={SCHOOL_HR_SLIDER_MAX}
            step={1}
            value={sliderValue}
            aria-valuetext={`${sliderValue} staff`}
            onChange={(e) => setRaw(e.target.value)}
            className="cz-range w-full"
          />
          <div className="mono mt-1 flex justify-between text-[10px] text-ink-faint" aria-hidden="true">
            <span>{SCHOOL_HR_SLIDER_MIN}</span>
            <span>{SCHOOL_HR_SLIDER_MAX}+</span>
          </div>
        </div>
      </div>
      <p id={msgId} aria-live="polite" className={`mt-2 min-h-[1.25rem] text-xs ${parsed.ok ? "text-ink-faint" : "text-red-400"}`}>
        {parsed.ok
          ? staff! > SCHOOL_HR_SLIDER_MAX
            ? `More than ${SCHOOL_HR_SLIDER_MAX} staff — type the exact number above.`
            : "Count everyone who will use the system: teaching, support and office staff."
          : HEADCOUNT_MESSAGES[parsed.reason]}
      </p>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announced}
      </p>

      {/* Plan comparison */}
      {quotes ? (
        <fieldset className="mt-4">
          <legend className="mono text-xs uppercase tracking-wider text-ink-faint">Compare licences</legend>
          <div className={pc("mt-3 grid gap-3 sm:grid-cols-2", "mt-2 grid gap-2")}>
            {quotes.map((q) => {
              const checked = q.plan.id === plan;
              return (
                <label
                  key={q.plan.id}
                  className={`relative flex cursor-pointer flex-col rounded-2xl border transition-colors focus-within:ring-2 focus-within:ring-accent-cyan/40 ${pc("p-5", "p-3.5")} ${
                    checked ? "border-accent-cyan bg-accent-cyan/[0.06]" : "border-line bg-void hover:border-ink/25"
                  }`}
                >
                  <input
                    type="radio"
                    name={`${uid}-plan`}
                    value={q.plan.id}
                    checked={checked}
                    onChange={() => setPlan(q.plan.id)}
                    className="sr-only"
                  />
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-display text-lg font-bold text-ink">{q.plan.name}</span>
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${checked ? "border-accent-cyan" : "border-ink/30"}`}
                    >
                      {checked && <span className="h-2.5 w-2.5 rounded-full bg-accent-cyan" />}
                    </span>
                  </span>
                  <span className="mt-1 text-xs text-ink-faint">
                    {formatGBP(q.plan.perEmployeeMonthly)} per employee / month · minimum {formatGBP(q.plan.minimumAnnual)} a year
                  </span>
                  <span className={`${pc("mt-4", "mt-2")} flex items-baseline gap-2`}>
                    <span className={`font-display font-bold tracking-tight text-ink ${pc("text-3xl", "text-2xl")}`}>{formatGBP(q.annual)}</span>
                    <span className="text-sm text-ink-muted">a year</span>
                  </span>
                  <span className="mt-1 text-xs text-ink-muted">
                    {formatGBP(q.monthlyEquivalent)} a month equivalent
                    {q.minimumApplies && " · minimum annual fee applies"}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <p className="mt-4 rounded-2xl border border-line bg-void p-5 text-sm text-ink-muted">
          {parsed.ok === false && parsed.reason === "too-large" ? SCHOOL_HR_TAILORED_NOTE : "Enter a number of staff to compare licences."}
        </p>
      )}

      {/* Summary for the selected plan */}
      {selected && (
        <dl className={`${pc("mt-5 sm:grid-cols-4", "mt-3 grid-cols-2")} grid gap-px overflow-hidden rounded-2xl border border-line bg-line`}>
          {[
            ["Annual licence", formatGBP(selected.annual)],
            ["Monthly equivalent", formatGBP(selected.monthlyEquivalent)],
            ["Onboarding (separate)", `from ${formatGBP(SCHOOL_HR_ONBOARDING_FROM)}`],
            ["First-year estimate", formatGBP(selected.firstYear)],
          ].map(([term, value]) => (
            <div key={term} className={`bg-void ${pc("px-4 py-3", "px-3 py-2")}`}>
              <dt className="mono text-[10px] uppercase tracking-wider text-ink-faint">{term}</dt>
              <dd className={`mt-1 font-display font-bold text-ink ${pc("text-lg", "text-sm")}`}>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className={pc("mt-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between", "mt-3 flex flex-col gap-3")}>
        <p className="max-w-xl text-xs leading-relaxed text-ink-faint">
          {staff && staff >= SCHOOL_HR_LARGE_STAFF
            ? SCHOOL_HR_TAILORED_NOTE
            : `${selected ? `${selected.plan.name}, ${staff} staff. ` : ""}First-year estimate = annual licence + onboarding from ${formatGBP(SCHOOL_HR_ONBOARDING_FROM)}. Final pricing follows your school’s agreed scope; trusts and multi-school arrangements are tailored. ${VAT_STATEMENT}`}
        </p>
        <a
          href={quoteHref}
          onClick={requestQuote}
          className={`inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-ink text-sm font-semibold text-void transition-colors hover:bg-accent-cyan ${pc("px-6 py-3 md:self-auto", "px-5 py-2.5")}`}
        >
          Request this quotation <span aria-hidden="true">→</span>
        </a>
      </div>
      {!compact && !panel && (
        <p className="mt-4 text-xs text-ink-faint">
          Your selection ({SCHOOL_HR_PLANS[plan].name}
          {staff ? `, ${staff} staff` : ""}) is carried into the enquiry form — nothing is saved or sent until you submit it.
        </p>
      )}
    </section>
  );
}
