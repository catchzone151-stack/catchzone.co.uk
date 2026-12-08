import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { AtmosphereLayer } from "@/components/ui/AtmosphereLayer";
import { BetterTogether } from "@/components/pricing/BetterTogether";
import { OfferCard, PriceTag, Disclosure, Bullets } from "@/components/pricing/OfferCard";
import { PricingTabs } from "@/components/pricing/PricingTabs";
import { SchoolHrCalculator } from "@/components/school-hr/SchoolHrCalculator";
import { BookCallLink } from "@/components/booking/BookCallLink";
import { OpenConnectButton } from "@/components/connect/OpenConnectButton";
import { isBookable } from "@/data/booking";
import {
  careTerms,
  VAT_STATEMENT,
  categories,
  formatGBP,
  formatPrice,
  offerById,
  offerEnquiryHref,
  offersIn,
  paymentTerms,
  pricingFaqs,
  projectTerms,
  type Category,
  type Offer,
} from "@/data/pricing";
import { SCHOOL_HR_ONBOARDING_FROM, SCHOOL_HR_PLANS, SCHOOL_HR_TAILORED_NOTE } from "@/lib/schoolHrPricing";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import { AccordionGroup } from "@/components/ui/AccordionGroup";

export const metadata: Metadata = pageMetadata({
  title: "Pricing — Websites, Apps & Business Platforms | CatchZone",
  description:
    "Clear prices for AI assistants and receptionists, business automation, website health checks, essential and bespoke websites, care plans, apps, platforms and School HR.",
  path: "/pricing",
});

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: pricingFaqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

function PanelHeading({ category, index }: { category: Category; index: number }) {
  return (
    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div className="max-w-2xl">
        <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">
          {String(index + 1).padStart(2, "0")} · {category.shortName}
        </p>
        <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-ink md:text-4xl">{category.name}</h2>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">{category.intro}</p>
      </div>
      <Link
        href={category.page}
        className="inline-flex shrink-0 items-center gap-2 self-start text-sm font-semibold text-accent-cyan md:self-auto"
      >
        About {category.shortName.toLowerCase() === "software engineering" ? "platforms & apps" : category.shortName}
        <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

function Panel({ category, index, children }: { category: Category; index: number; children: React.ReactNode }) {
  return (
    <section
      id={category.anchor}
      data-pricing-panel
      aria-label={category.name}
      className="scroll-mt-40 py-14 outline-none md:py-20"
    >
      <PanelHeading category={category} index={index} />
      <AccordionGroup name={`pricing-${category.id}`} className="mt-10">
        {children}
      </AccordionGroup>
    </section>
  );
}

function Grid({ offers, cols = 3 }: { offers: Offer[]; cols?: 2 | 3 }) {
  return (
    <div className={`grid gap-5 md:grid-cols-2 ${cols === 3 ? "xl:grid-cols-3" : ""}`}>
      {offers.map((o, i) => (
        <OfferCard key={o.id} offer={o} delay={(i % 3) * 0.04} showPage />
      ))}
    </div>
  );
}

function FlagshipCard({ offer }: { offer: Offer }) {
  return (
    <Reveal>
      <article
        id={offer.anchor}
        aria-labelledby={`${offer.anchor}-title`}
        className="relative scroll-mt-40 overflow-hidden rounded-2xl border border-accent-iris/30 bg-surface-raised p-8 md:p-10"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent-iris/10 blur-3xl" aria-hidden="true" />
        <div className="relative grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-14">
          <div className="flex flex-col">
            <span className="mono text-xs uppercase tracking-wider text-accent-iris">Flagship Service</span>
            <h3 id={`${offer.anchor}-title`} className="mt-3 font-display text-2xl font-bold text-ink md:text-3xl">
              {offer.name}
            </h3>
            <PriceTag price={offer.price} tone="iris" />
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">{offer.summary}</p>
            {offer.note && <p className="mt-4 max-w-xl text-xs leading-relaxed text-ink-muted">{offer.note}</p>}
            <p className="mono mt-6 text-[11px] uppercase tracking-wider text-ink-faint">
              Payment · <span className="normal-case tracking-normal text-ink-muted">{paymentTerms[offer.payment].label}</span>
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-8">
              <Link
                href={offerEnquiryHref(offer)}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan"
              >
                {offer.cta}
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/#ecosystem" className="inline-flex items-center gap-2 text-sm font-semibold text-accent-iris">
                See the ecosystem model
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
          <div className="md:border-l md:border-line md:pl-10">
            <p className="mono text-[11px] uppercase tracking-wider text-ink-faint">{offer.includesLabel}</p>
            <ol className="mt-4 space-y-3">
              {offer.includes.map((item, i) => (
                <li key={item} className="flex items-baseline gap-4 text-sm leading-relaxed text-ink">
                  <span className="mono text-[11px] text-accent-iris">{String(i + 1).padStart(2, "0")}</span>
                  {item}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

function SchoolHrPricingCard() {
  const offer = offerById("school-hr")!;
  return (
    <Reveal className="flex">
      <article
        id={offer.anchor}
        aria-labelledby="school-hr-price-title"
        className="flex flex-1 scroll-mt-40 flex-col rounded-2xl border border-line bg-surface p-7 md:p-8"
      >
        <h3 id="school-hr-price-title" className="font-display text-xl font-bold text-ink md:text-2xl">
          {offer.name}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted md:text-base">{offer.summary}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {Object.values(SCHOOL_HR_PLANS).map((plan) => (
            <div key={plan.id} className="rounded-xl border border-line bg-void p-5">
              <p className="font-display text-base font-bold text-ink">{plan.name}</p>
              <p className="mt-2 flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-bold text-ink">{formatGBP(plan.perEmployeeMonthly)}</span>
                <span className="text-xs text-ink-muted">per employee / month</span>
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                Billed annually · minimum {formatGBP(plan.minimumAnnual)} a year
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-muted">
          Basic onboarding from <span className="font-semibold text-ink">{formatGBP(SCHOOL_HR_ONBOARDING_FROM)}</span>, invoiced
          separately. Licences include hosting, maintenance, updates, backups and defined support.
        </p>
        <p className="mt-4 border-l border-accent-cyan/40 pl-3 text-xs leading-relaxed text-ink-muted">{SCHOOL_HR_TAILORED_NOTE}</p>
        <p className="mono mt-6 text-[11px] uppercase tracking-wider text-ink-faint">
          Payment · <span className="normal-case tracking-normal text-ink-muted">{paymentTerms[offer.payment].label}</span>
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-7">
          <Link
            href="/school-hr#school-hr-contact"
            className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent-cyan hover:text-accent-cyan"
          >
            Request a School HR quotation <span aria-hidden="true">→</span>
          </Link>
          <Link href="/school-hr" className="text-sm font-semibold text-accent-cyan">
            Explore School HR <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    </Reveal>
  );
}

export default function PricingPage() {
  const canBook = isBookable("consultation");
  const software = offersIn("software").filter((o) => !o.flagship);
  const flagship = offerById("complete-ecosystem")!;
  const tabs = categories.map((c) => ({ anchor: c.anchor, label: c.shortName }));

  return (
    <div className="pt-32">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd([["Pricing", "/pricing"]])) }}
      />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd) }}
      />

      <section className="relative overflow-hidden pb-12">
        <AtmosphereLayer />
        <div className="shell relative z-10">
          <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">Pricing</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold text-ink md:text-5xl">
            Clear prices, from a {formatPrice(offerById("website-health-check")!.price)} check to a complete ecosystem
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            Every price says what it is: fixed, a starting price, a monthly fee or a tailored quotation. Starting
            prices are for a clearly defined scope — your quotation follows a conversation about what you need.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/start-a-project"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan"
            >
              Start a Project
              <span aria-hidden="true">→</span>
            </Link>
            <OpenConnectButton className="inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent-cyan">
              Not sure? Ask CatchZone Connect
              <span aria-hidden="true">→</span>
            </OpenConnectButton>
          </div>
        </div>
      </section>

      <div className="shell">
        <PricingTabs tabs={tabs} />

        <Panel category={categories[0]!} index={0}>
          <Grid offers={offersIn("ai-automation")} />
        </Panel>

        <Panel category={categories[1]!} index={1}>
          <Grid offers={offersIn("websites")} cols={2} />
        </Panel>

        <Panel category={categories[2]!} index={2}>
          <div className="grid gap-5 lg:grid-cols-2">
            <SchoolHrPricingCard />
            <OfferCard offer={offerById("voice")!} delay={0.05} showPage />
          </div>
          <div className="mt-8">
            <SchoolHrCalculator variant="compact" />
          </div>
        </Panel>

        <Panel category={categories[3]!} index={3}>
          <Grid offers={offersIn("care")} />
          <Disclosure title="Care plan terms">
            <Bullets items={careTerms} />
          </Disclosure>
        </Panel>

        <Panel category={categories[4]!} index={4}>
          <div className="space-y-5">
            <Grid offers={software} />
            <FlagshipCard offer={flagship} />
          </div>
          <div id="better-together" className="mt-16 grid scroll-mt-40 gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">Combined builds</p>
              <h3 className="mt-4 font-display text-3xl font-bold leading-tight text-ink md:text-4xl">Better Together</h3>
              <p className="mt-5 max-w-md text-base leading-relaxed text-ink-muted">
                Some projects need more than one solution. Combine services into a connected build, with a tailored
                starting price where shared development reduces duplication.
              </p>
              <p className="mt-4 max-w-md text-xs leading-relaxed text-ink-faint">
                Scoped starting examples, not automatic fixed-price discounts. Need three or more parts working
                together? See the{" "}
                <a href={`#${flagship.anchor}`} className="text-ink-muted underline underline-offset-2 hover:text-ink">
                  Complete Digital Ecosystem
                </a>
                .
              </p>
            </div>
            <BetterTogether />
          </div>
        </Panel>
      </div>

      <section id="payment-terms" aria-labelledby="payment-title" className="scroll-mt-24 border-t border-line bg-surface py-16 md:py-24">
        <div className="shell">
          <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">Payment terms</p>
          <h2 id="payment-title" className="mt-4 max-w-2xl font-display text-3xl font-bold text-ink md:text-4xl">
            How payments work
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
            Simple stages, agreed in writing before work starts. We don’t take card payments online — every
            engagement starts with a written proposal and an invoice.
          </p>
          <div className="mt-10 overflow-x-auto rounded-2xl border border-line bg-void" tabIndex={0} role="region" aria-labelledby="payment-title">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <caption className="sr-only">Payment schedule by type of work</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="px-5 py-4 font-display text-base font-bold text-ink">
                    Type of work
                  </th>
                  <th scope="col" className="px-5 py-4 font-display text-base font-bold text-ink">
                    Payment
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Website Health Check, Improvement Package, Automation Review", paymentTerms.upfront.label],
                  ["Essential websites and starter automations", paymentTerms["two-stage"].label],
                  ["Bespoke websites, applications, platforms and ecosystems", paymentTerms["three-stage"].label],
                  ["Care plans and managed AI services", paymentTerms.monthly.label],
                  ["School HR licences", paymentTerms.annual.label],
                  ["Tailored work (Voice, advanced AI)", paymentTerms.proposal.label],
                ].map(([type, term]) => (
                  <tr key={type} className="border-b border-line last:border-0">
                    <th scope="row" className="px-5 py-4 align-top font-normal text-ink">
                      {type}
                    </th>
                    <td className="px-5 py-4 align-top text-ink-muted">{term}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-ink-faint">{VAT_STATEMENT}</p>

          <h3 className="mt-14 font-display text-xl font-bold text-ink md:text-2xl">What every proposal covers</h3>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projectTerms.map((t, i) => (
              <Reveal as="li" key={t.title} delay={(i % 3) * 0.05} className="rounded-2xl border border-line bg-void p-6">
                <h4 className="font-display text-base font-bold text-ink">{t.title}</h4>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t.body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="pricing-faq-title" className="border-t border-line py-16 md:py-24">
        <div className="shell grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">FAQ</p>
            <h2 id="pricing-faq-title" className="mt-4 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
              Pricing questions
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-ink-muted">
              Can’t find your answer?{" "}
              <a
                href="mailto:info@catchzone.co.uk"
                className="text-accent-cyan underline decoration-accent-cyan/40 underline-offset-2 hover:decoration-accent-cyan"
              >
                info@catchzone.co.uk
              </a>
            </p>
          </div>
          <AccordionGroup name="pricing-faq" className="divide-y divide-line border-y border-line">
            {pricingFaqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-6 text-left [&::-webkit-details-marker]:hidden">
                  <h3 className="font-display text-lg font-bold text-ink">{f.q}</h3>
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-ink-muted transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">{f.a}</p>
              </details>
            ))}
          </AccordionGroup>
        </div>
      </section>

      <section className="border-t border-line py-16 md:py-24">
        <div className="shell">
          <Reveal className="flex flex-col gap-6 rounded-2xl border border-line bg-surface-raised p-7 md:flex-row md:items-center md:justify-between md:p-10">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink md:text-3xl">Not sure which fits?</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted md:text-base">
                Tell us what you need — no technical specification required — and we’ll recommend the right approach
                and a quotation.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/start-a-project"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan"
              >
                Start a Project
                <span aria-hidden="true">→</span>
              </Link>
              {canBook ? (
                <BookCallLink
                  event="consultation"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent-cyan"
                >
                  Book a consultation
                  <span aria-hidden="true">→</span>
                </BookCallLink>
              ) : (
                <Link
                  href="/start-a-project?service=consultation"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent-cyan"
                >
                  Arrange a consultation
                  <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
