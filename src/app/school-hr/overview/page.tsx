import type { Metadata } from "next";
import { OverviewList, OverviewSection, OverviewSheet } from "@/components/print/OverviewSheet";
import { PACKAGES } from "@/data/schoolHr";
import { formatGBP, paymentTerms, VAT_STATEMENT } from "@/data/pricing";
import {
  SCHOOL_HR_ONBOARDING_FROM,
  SCHOOL_HR_PLAN_IDS,
  SCHOOL_HR_PLANS,
  SCHOOL_HR_TAILORED_NOTE,
  schoolHrQuote,
} from "@/lib/schoolHrPricing";
import { pageMetadata } from "@/lib/seo";

/** A printable copy of /school-hr for governors and business managers — not a separate landing page. */
export const metadata: Metadata = pageMetadata({
  title: "CatchZone School HR — Printable Overview | CatchZone",
  description:
    "A printable overview of CatchZone School HR: workflows, Essentials and Standard licences, example licence costs, onboarding and procurement information.",
  path: "/school-hr/overview",
  noindex: true,
});

const EXAMPLE_STAFF = [20, 50, 80, 100, 150];

export default function SchoolHrOverviewPage() {
  const [essentials, standard] = PACKAGES;
  return (
    <OverviewSheet
      backHref="/school-hr"
      backLabel="Back to CatchZone School HR"
      logo={{ src: "/brand/school-hr/catchzone-school-hr-logo-light.svg", width: 1551, height: 652, alt: "CatchZone School HR" }}
      title="Less paperwork. More time for your school."
      subtitle="Additional hours, leave, TOIL and return-to-work forms — requested, approved and recorded in one straightforward platform designed around how schools work."
      updated="December 2026"
    >
      <OverviewSection title="What it does">
        <OverviewList items={essentials!.features} columns={2} />
      </OverviewSection>

      <OverviewSection title="Licences">
        {/* Scrolls sideways on very narrow phones; prints in full. */}
        <div className="overflow-x-auto print:overflow-visible" tabIndex={0} role="region" aria-label="School HR licences">
          <table className="w-full min-w-[30rem] border-collapse text-left text-sm print:min-w-0">
            <caption className="sr-only">School HR licences</caption>
            <thead>
              <tr className="border-b border-line text-xs text-ink-faint">
                <th scope="col" className="py-2 pr-4 font-medium">Licence</th>
                <th scope="col" className="py-2 pr-4 font-medium">Per employee / month</th>
                <th scope="col" className="py-2 pr-4 font-medium">Minimum a year</th>
                <th scope="col" className="py-2 font-medium">Covers</th>
              </tr>
            </thead>
            <tbody>
              {[essentials!, standard!].map((p) => (
                <tr key={p.id} className="border-b border-line align-top">
                  <th scope="row" className="py-3 pr-4 font-semibold text-ink">{p.name}</th>
                  <td className="py-3 pr-4 text-ink">{formatGBP(SCHOOL_HR_PLANS[p.id].perEmployeeMonthly)}</td>
                  <td className="py-3 pr-4 text-ink">{formatGBP(SCHOOL_HR_PLANS[p.id].minimumAnnual)}</td>
                  <td className="py-3 text-ink-muted">{p.positioning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3">
          Billed annually in advance by invoice. Basic onboarding from {formatGBP(SCHOOL_HR_ONBOARDING_FROM)}, invoiced
          separately. Standard adds: {standard!.features.join(" · ")}.
        </p>
      </OverviewSection>

      <OverviewSection title="Example annual licence costs">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Example annual licence costs at published list prices</caption>
          <thead>
            <tr className="border-b border-line text-xs text-ink-faint">
              <th scope="col" className="py-2 pr-4 font-medium">Staff</th>
              {SCHOOL_HR_PLAN_IDS.map((id) => (
                <th key={id} scope="col" className="py-2 pr-4 font-medium">
                  {SCHOOL_HR_PLANS[id].name} a year
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {EXAMPLE_STAFF.map((n) => (
              <tr key={n} className="border-b border-line">
                <th scope="row" className="py-2 pr-4 font-semibold text-ink">{n}</th>
                {SCHOOL_HR_PLAN_IDS.map((id) => {
                  const q = schoolHrQuote(id, n);
                  return (
                    <td key={id} className="py-2 pr-4 text-ink">
                      {formatGBP(q.annual)}
                      {q.minimumApplies && <span className="text-ink-faint"> (minimum)</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3">
          Published list prices: employees × monthly rate × 12, or the minimum annual fee if higher. First-year estimate =
          annual licence + onboarding from {formatGBP(SCHOOL_HR_ONBOARDING_FROM)}. Your written quotation confirms the
          final figure. {VAT_STATEMENT}
        </p>
      </OverviewSection>

      <OverviewSection title="Every licence includes">
        <OverviewList items={["Hosting", "Routine maintenance", "Standard software updates", "Backups", "A defined level of support"]} columns={2} />
      </OverviewSection>

      <OverviewSection title="Academy trusts and switching schools">
        <p className="text-ink">{SCHOOL_HR_TAILORED_NOTE}</p>
      </OverviewSection>

      <OverviewSection title="How adoption works">
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["1. Understand your school", "Your current processes, roles, approval rules and priorities."],
            ["2. Configure and validate", "Workflows, rules and permissions agreed, then tested together."],
            ["3. Pilot and roll out", "An agreed pilot, review, then wider use across the school."],
          ].map(([t, d]) => (
            <li key={t} className="rounded-xl border border-line p-4">
              <p className="font-semibold text-ink">{t}</p>
              <p className="mt-1">{d}</p>
            </li>
          ))}
        </ol>
      </OverviewSection>

      <OverviewSection title="Good to know">
        <OverviewList
          items={[
            "Browser-based for phones, tablets and computers; every user signs in and sees only what their role allows.",
            "Finance-ready records and agreed exports. It is not a payroll system and we don’t claim integrations with specific payroll products.",
            "Optional modules (for example appraisal or recruitment workflows) are scoped and quoted individually.",
            `Licences: ${paymentTerms.annual.label.toLowerCase()}. No online card payments; a written proposal comes first.`,
          ]}
        />
      </OverviewSection>

      <OverviewSection title="Next steps">
        <p className="text-ink">
          Book a demonstration or request a quotation at catchzone.co.uk/school-hr, or email info@catchzone.co.uk.
        </p>
      </OverviewSection>
    </OverviewSheet>
  );
}
