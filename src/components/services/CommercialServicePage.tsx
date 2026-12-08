import Link from "next/link";
import { AtmosphereLayer } from "@/components/ui/AtmosphereLayer";
import { Reveal } from "@/components/ui/Reveal";
import { FlowDiagram } from "@/components/ai/FlowDiagram";
import { AiGlyph } from "@/components/ai/AiGlyph";
import { OfferCard, Bullets } from "@/components/pricing/OfferCard";
import { BookCallLink } from "@/components/booking/BookCallLink";
import { OpenConnectButton } from "@/components/connect/OpenConnectButton";
import { isBookable } from "@/data/booking";
import { formatPrice, offerById, offerEnquiryHref, priceQualifier, type Offer } from "@/data/pricing";
import type { ServicePage } from "@/data/servicePages";
import { breadcrumbJsonLd, jsonLd, serviceJsonLd } from "@/lib/seo";
import { AccordionGroup } from "@/components/ui/AccordionGroup";

const primaryBtn =
  "inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan";
const secondaryBtn =
  "inline-flex items-center gap-2 rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-accent-cyan hover:text-accent-cyan";

function SecondaryAction({ page, className }: { page: ServicePage; className: string }) {
  const { secondary } = page;
  if (secondary.kind === "connect") {
    return (
      <OpenConnectButton className={className}>
        {secondary.label}
      </OpenConnectButton>
    );
  }
  if (secondary.kind === "booking") {
    // Booking stays hidden until a real Cal.com event is configured; the honest
    // fallback is a consultation request through Start a Project.
    return isBookable("consultation") ? (
      <BookCallLink event="consultation" className={className}>
        {secondary.label}
      </BookCallLink>
    ) : (
      <Link href="/start-a-project?service=consultation" className={className}>
        Arrange a consultation
      </Link>
    );
  }
  return (
    <Link href={secondary.href ?? "/start-a-project"} className={className}>
      {secondary.label}
    </Link>
  );
}

function SectionTitle({ eyebrow, title, intro, id }: { eyebrow?: string; title: string; intro?: string; id?: string }) {
  return (
    <Reveal className="max-w-2xl">
      {eyebrow && <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">{eyebrow}</p>}
      <h2 id={id} className={`font-display text-2xl font-bold leading-tight text-ink md:text-4xl ${eyebrow ? "mt-3" : ""}`}>
        {title}
      </h2>
      {intro && <p className="mt-4 text-base leading-relaxed text-ink-muted">{intro}</p>}
    </Reveal>
  );
}

function HeroPrices({ offers }: { offers: Offer[] }) {
  return (
    <Reveal delay={0.08} className="rounded-3xl border border-line bg-surface/80 p-6 backdrop-blur-sm md:p-8">
      <p className="mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">{offers.length > 1 ? "Starting prices" : "Pricing"}</p>
      <ul className="mt-4 divide-y divide-line">
        {offers.map((o) => (
          <li key={o.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 first:pt-0 last:pb-0">
            <span className="text-sm font-semibold text-ink">{o.name}</span>
            <span className="ml-auto text-right">
              <span className="font-display text-lg font-bold text-ink">{formatPrice(o.price)}</span>
              <span className="block text-xs text-ink-faint">{priceQualifier(o.price)}</span>
            </span>
          </li>
        ))}
      </ul>
      <a href="#pricing" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent-cyan">
        What’s included <span aria-hidden="true">↓</span>
      </a>
    </Reveal>
  );
}

/**
 * The shared layout for the 2027 commercial service pages: outcome hero,
 * problem, solution, use cases, prices with inclusions, enhancements,
 * onboarding, safeguards, usage and support, limits, evidence, FAQs and a
 * clear next step. All content comes from `src/data/servicePages.ts` and all
 * prices from `src/data/pricing.ts`.
 */
export function CommercialServicePage({ page }: { page: ServicePage }) {
  const heroOffers = page.heroOffers.map((id) => offerById(id)!);
  const pricingOffers = page.pricing.offers.map((id) => offerById(id)!);
  const primary = offerById(page.primaryOffer)!;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  const gridCols =
    pricingOffers.length === 1 ? "mx-auto max-w-2xl" : pricingOffers.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3";

  return (
    <div>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: jsonLd([
            serviceJsonLd({
              name: page.name,
              description: page.description,
              path: page.path,
              outputs: pricingOffers.map((o) => o.name),
            }),
            breadcrumbJsonLd([["Services", "/services"], [page.name, page.path]]),
            faqJsonLd,
          ]),
        }}
      />

      {/* Hero */}
      <section className="relative overflow-hidden pb-16 pt-32 md:pb-24 md:pt-40">
        <AtmosphereLayer tone="cyan" />
        <div className="shell relative z-10 grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16">
          <div>
            <nav aria-label="Breadcrumb" className="mono text-[11px] uppercase tracking-[0.18em] text-ink-faint">
              <Link href="/services" className="transition-colors hover:text-ink">
                Services
              </Link>
              <span aria-hidden="true"> / </span>
              <span aria-current="page" className="text-ink-muted">
                {page.name}
              </span>
            </nav>
            <p className="mono mt-6 text-xs uppercase tracking-[0.25em] text-accent-cyan">{page.eyebrow}</p>
            <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.05] text-ink sm:text-5xl md:text-6xl">
              {page.h1}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted md:text-lg">{page.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={offerEnquiryHref(primary)} className={primaryBtn}>
                Request a Quote <span aria-hidden="true">→</span>
              </Link>
              <SecondaryAction page={page} className={secondaryBtn} />
            </div>
          </div>
          <HeroPrices offers={heroOffers} />
        </div>
      </section>

      {/* Problem → solution */}
      <section className="border-t border-line py-16 md:py-24" aria-labelledby="solution-title">
        <div className="shell grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal className="rounded-2xl border border-line bg-surface p-7 md:p-8">
            <h2 className="mono text-xs uppercase tracking-wider text-ink-faint">{page.problem.title}</h2>
            <Bullets items={page.problem.points} />
          </Reveal>
          <Reveal delay={0.06}>
            <h2 id="solution-title" className="font-display text-2xl font-bold leading-tight text-ink md:text-4xl">
              {page.solution.title}
            </h2>
            {page.solution.body.map((p) => (
              <p key={p} className="mt-4 text-base leading-relaxed text-ink-muted">
                {p}
              </p>
            ))}
          </Reveal>
        </div>
        {page.solution.flow && (
          <div className="shell mt-14 md:mt-20">
            <FlowDiagram {...page.solution.flow} />
          </div>
        )}
      </section>

      {/* Categories (overview page) */}
      {page.categories && (
        <section className="border-t border-line bg-surface py-16 md:py-24" aria-labelledby="categories-title">
          <div className="shell">
            <SectionTitle id="categories-title" title={page.categories.title} intro={page.categories.intro} />
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {page.categories.items.map((c, i) => (
                <Reveal as="li" key={c.title} delay={i * 0.05} className="rounded-2xl border border-line bg-void p-6">
                  <AiGlyph id={c.glyph} className="h-8 w-8 text-accent-cyan" />
                  <h3 className="mt-4 font-display text-lg font-bold text-ink">{c.title}</h3>
                  <Bullets items={c.points} />
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Use cases */}
      <section className="border-t border-line py-16 md:py-24" aria-labelledby="usecases-title">
        <div className="shell">
          <SectionTitle id="usecases-title" title={page.useCases.title} intro={page.useCases.intro} />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {page.useCases.items.map((u, i) => (
              <Reveal as="li" key={u.title} delay={(i % 3) * 0.05} className="rounded-2xl border border-line bg-surface p-6">
                <h3 className="font-display text-base font-bold text-ink">{u.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{u.body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-24 border-t border-line bg-surface py-16 md:py-24" aria-labelledby="pricing-title">
        <div className="shell">
          <SectionTitle id="pricing-title" eyebrow="Pricing" title={page.pricing.title} intro={page.pricing.intro} />
          <AccordionGroup name="service-pricing" className={`mt-10 grid gap-5 ${gridCols}`}>
            {pricingOffers.map((o, i) => (
              <OfferCard key={o.id} offer={o} delay={(i % 3) * 0.05} showPage={pricingOffers.length > 1 && !o.page.startsWith(page.path)} />
            ))}
          </AccordionGroup>
          <p className="mt-8 text-sm text-ink-muted">
            Starting prices are for a clearly defined scope; your quotation follows a conversation about what you need.{" "}
            <Link href="/pricing" className="font-semibold text-accent-cyan">
              See all pricing →
            </Link>
          </p>
        </div>
      </section>

      {/* Integrations / enhancements */}
      {page.integrations && (
        <section className="border-t border-line py-16 md:py-20" aria-labelledby="integrations-title">
          <div className="shell grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <SectionTitle id="integrations-title" title={page.integrations.title} intro={page.integrations.intro} />
            <Reveal delay={0.06}>
              <ul className="flex flex-wrap gap-2.5">
                {page.integrations.items.map((item) => (
                  <li key={item} className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink-muted">
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>
      )}

      {/* Onboarding */}
      <section className="border-t border-line py-16 md:py-24" aria-labelledby="onboarding-title">
        <div className="shell">
          <SectionTitle id="onboarding-title" title={page.onboarding.title} />
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {page.onboarding.steps.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.05} className="relative rounded-2xl border border-line bg-surface p-6">
                <span className="mono text-xs text-accent-cyan">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-display text-lg font-bold text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Safeguards / support / limits */}
      <section className="border-t border-line bg-surface py-16 md:py-24" aria-label="Safeguards, support and limitations">
        <div className="shell grid gap-5 lg:grid-cols-3">
          {[page.safeguards, page.support, page.limitations].map((block, i) => (
            <Reveal key={block.title} delay={i * 0.05} className="rounded-2xl border border-line bg-void p-7">
              <h2 className="font-display text-lg font-bold text-ink">{block.title}</h2>
              <Bullets items={block.items} tone={i === 2 ? "iris" : "cyan"} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Comparison */}
      {page.compare && (
        <section className="border-t border-line py-16 md:py-24" aria-labelledby="compare-title">
          <div className="shell">
            <SectionTitle id="compare-title" title={page.compare.title} intro={page.compare.intro} />
            <Reveal delay={0.06} className="mt-10">
              {/* Keyboard-scrollable on narrow screens (focusable, named region). */}
              <div className="overflow-x-auto rounded-2xl border border-line" tabIndex={0} role="region" aria-labelledby="compare-title">
                <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                  <caption className="sr-only">{page.compare.title}</caption>
                  <thead>
                    <tr className="border-b border-line bg-surface">
                      <th scope="col" className="w-1/4 px-5 py-4 font-medium text-ink-faint">
                        <span className="sr-only">Comparison</span>
                      </th>
                      <th scope="col" className="px-5 py-4 font-display text-base font-bold text-ink">
                        {page.compare.columns[0]}
                      </th>
                      <th scope="col" className="px-5 py-4 font-display text-base font-bold text-ink">
                        {page.compare.columns[1]}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {page.compare.rows.map((r) => (
                      <tr key={r.label} className="border-b border-line last:border-0">
                        <th scope="row" className="mono px-5 py-4 align-top text-[11px] font-normal uppercase tracking-wider text-ink-faint">
                          {r.label}
                        </th>
                        <td className="px-5 py-4 align-top text-ink-muted">{r.a}</td>
                        <td className="px-5 py-4 align-top text-ink-muted">{r.b}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* Evidence */}
      <section className="border-t border-line py-16 md:py-20" aria-labelledby="evidence-title">
        <div className="shell">
          <Reveal className="relative overflow-hidden rounded-3xl border border-accent-cyan/20 bg-surface-raised p-8 md:p-12">
            <div
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent-cyan/10 blur-3xl"
              aria-hidden="true"
            />
            <h2 id="evidence-title" className="relative font-display text-2xl font-bold text-ink md:text-3xl">
              {page.evidence.title}
            </h2>
            <p className="relative mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">{page.evidence.body}</p>
            <div className="relative mt-6 flex flex-wrap gap-x-6 gap-y-3">
              {page.slug === "digital-concierge" || page.slug === "ai-automation" ? (
                <OpenConnectButton className="inline-flex items-center gap-2 text-sm font-semibold text-accent-cyan">
                  Open CatchZone Connect <span aria-hidden="true">→</span>
                </OpenConnectButton>
              ) : null}
              {page.evidence.link && (
                <Link href={page.evidence.link.href} className="inline-flex items-center gap-2 text-sm font-semibold text-accent-cyan">
                  {page.evidence.link.label} <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-line py-16 md:py-24" aria-labelledby="faq-title">
        <div className="shell grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
          <SectionTitle id="faq-title" eyebrow="FAQ" title="Questions, answered" />
          <AccordionGroup name="service-faq" className="divide-y divide-line border-y border-line">
            {page.faqs.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-6 py-4 text-left text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-ink-muted transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-5 pr-10 text-sm leading-relaxed text-ink-muted md:text-base">{f.a}</p>
              </details>
            ))}
          </AccordionGroup>
        </div>
      </section>

      {/* Related + next step */}
      <section className="border-t border-line bg-surface py-16 md:py-24" aria-labelledby="next-title">
        <div className="shell">
          <h2 className="mono text-xs uppercase tracking-[0.25em] text-ink-faint">Related</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {page.related.map((r) => (
              <li key={r.href}>
                <Link
                  href={r.href}
                  className="block h-full rounded-2xl border border-line bg-void p-5 transition-colors hover:border-accent-cyan/40"
                >
                  <span className="font-display text-base font-bold text-ink">{r.label}</span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-ink-muted">{r.body}</span>
                </Link>
              </li>
            ))}
          </ul>

          <Reveal className="mt-14 rounded-3xl border border-line bg-void p-8 text-center md:p-12">
            <h2 id="next-title" className="font-display text-2xl font-bold text-ink md:text-4xl">
              Ready when you are.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
              Tell us what you need and we’ll reply with a clear scope and quotation — no obligation, no hard sell.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={offerEnquiryHref(primary)} className={primaryBtn}>
                Request a Quote <span aria-hidden="true">→</span>
              </Link>
              <SecondaryAction page={page} className={secondaryBtn} />
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
