/**
 * CatchZone School HR licence pricing — the one shared calculation used by
 * the School HR page calculator, the Pricing page, CatchZone Connect, the
 * enquiry email and the printable overview.
 *
 * Owner-approved basis (public list prices):
 *   Essentials  £1.75 per employee per month, billed annually, minimum £600 a year
 *   Standard    £2.15 per employee per month, billed annually, minimum £750 a year
 *   Basic onboarding from £350, invoiced separately
 *
 *   annual     = max(minimum, employees × rate × 12)
 *   first year = annual + onboarding (from)
 *
 * Arithmetic is done in whole pence so results are exact (80 × £2.15 × 12 = £2,064).
 * Trusts, special schools and multi-school arrangements are tailored — this
 * module never encodes customer-specific or discounted pricing.
 */

export type SchoolHrPlanId = "essentials" | "standard";

export interface SchoolHrPlan {
  id: SchoolHrPlanId;
  name: string;
  perEmployeeMonthly: number;
  minimumAnnual: number;
}

export const SCHOOL_HR_PLANS: Record<SchoolHrPlanId, SchoolHrPlan> = {
  essentials: { id: "essentials", name: "Essentials", perEmployeeMonthly: 1.75, minimumAnnual: 600 },
  standard: { id: "standard", name: "Standard", perEmployeeMonthly: 2.15, minimumAnnual: 750 },
};

export const SCHOOL_HR_PLAN_IDS: SchoolHrPlanId[] = ["essentials", "standard"];

export const SCHOOL_HR_ONBOARDING_FROM = 350;

/** The slider covers typical single schools; the number field accepts more. */
export const SCHOOL_HR_SLIDER_MIN = 1;
export const SCHOOL_HR_SLIDER_MAX = 300;

/**
 * Above this the calculator stops and suggests a tailored proposal — a
 * sensible ceiling for a self-serve estimate, not a product limit.
 */
export const SCHOOL_HR_MAX_STAFF = 5000;

/** Headcounts above a typical single school — show the multi-school note. */
export const SCHOOL_HR_LARGE_STAFF = 250;

/** Required wording for trusts, special schools and multi-school arrangements. */
export const SCHOOL_HR_TAILORED_NOTE =
  "Competitive pricing for individual schools and academy trusts. Tailored introductory, switching and multi-school arrangements are available. Speak to us about your existing requirements and licence costs.";

export type HeadcountResult =
  | { ok: true; value: number }
  | { ok: false; reason: "empty" | "not-a-number" | "zero" | "negative" | "decimal" | "too-large" };

export const HEADCOUNT_MESSAGES: Record<Exclude<HeadcountResult, { ok: true }>["reason"], string> = {
  empty: "Enter the number of staff to see an estimate.",
  "not-a-number": "Enter the number of staff as a whole number, for example 80.",
  zero: "Enter at least one member of staff.",
  negative: "The number of staff can’t be negative.",
  decimal: "Enter a whole number of staff, for example 80.",
  "too-large": `For more than ${SCHOOL_HR_MAX_STAFF.toLocaleString("en-GB")} staff we’ll prepare a tailored proposal.`,
};

/**
 * Parses a headcount typed by a person or read from a URL. Accepts "80",
 * " 1,200 " and numbers; rejects empty, zero, negative, decimal, non-numeric
 * and implausibly large values with a reason the UI can explain.
 */
export function parseHeadcount(input: unknown): HeadcountResult {
  let text: string;
  if (typeof input === "number") {
    if (!Number.isFinite(input)) return { ok: false, reason: "not-a-number" };
    text = String(input);
  } else if (typeof input === "string") {
    text = input.trim().replace(/,(?=\d{3}(\D|$))/g, "");
  } else {
    return { ok: false, reason: "empty" };
  }
  if (text === "") return { ok: false, reason: "empty" };
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(text)) return { ok: false, reason: "not-a-number" };
  const n = Number(text);
  if (!Number.isFinite(n)) return { ok: false, reason: "too-large" };
  if (n < 0) return { ok: false, reason: "negative" };
  if (n === 0) return { ok: false, reason: "zero" };
  if (!Number.isInteger(n)) return { ok: false, reason: "decimal" };
  if (n > SCHOOL_HR_MAX_STAFF) return { ok: false, reason: "too-large" };
  return { ok: true, value: n };
}

export interface SchoolHrQuote {
  plan: SchoolHrPlan;
  employees: number;
  /** Annual licence in pounds (exact to the penny). */
  annual: number;
  /** Annual licence ÷ 12. */
  monthlyEquivalent: number;
  /** True when the minimum annual fee applies rather than the per-employee total. */
  minimumApplies: boolean;
  onboardingFrom: number;
  /** Annual licence + onboarding (from). */
  firstYear: number;
}

const pence = (pounds: number) => Math.round(pounds * 100);

/** Annual licence for a valid headcount: max(minimum, employees × rate × 12). */
export function annualLicence(planId: SchoolHrPlanId, employees: number): number {
  const plan = SCHOOL_HR_PLANS[planId];
  const byEmployee = employees * pence(plan.perEmployeeMonthly) * 12;
  return Math.max(pence(plan.minimumAnnual), byEmployee) / 100;
}

export function schoolHrQuote(planId: SchoolHrPlanId, employees: number): SchoolHrQuote {
  const plan = SCHOOL_HR_PLANS[planId];
  const annualPence = Math.round(annualLicence(planId, employees) * 100);
  return {
    plan,
    employees,
    annual: annualPence / 100,
    monthlyEquivalent: Math.round(annualPence / 12) / 100,
    minimumApplies: employees * pence(plan.perEmployeeMonthly) * 12 < pence(plan.minimumAnnual),
    onboardingFrom: SCHOOL_HR_ONBOARDING_FROM,
    firstYear: (annualPence + pence(SCHOOL_HR_ONBOARDING_FROM)) / 100,
  };
}

/** Both plans for one headcount, Essentials first. */
export const compareSchoolHrPlans = (employees: number) =>
  SCHOOL_HR_PLAN_IDS.map((id) => schoolHrQuote(id, employees));

/** The headcount at which the per-employee total first exceeds the minimum. */
export function minimumThreshold(planId: SchoolHrPlanId): number {
  const plan = SCHOOL_HR_PLANS[planId];
  return Math.floor(pence(plan.minimumAnnual) / (pence(plan.perEmployeeMonthly) * 12)) + 1;
}

export const isSchoolHrPlanId = (value: unknown): value is SchoolHrPlanId =>
  value === "essentials" || value === "standard";
