import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import {
  formatGBP,
  offerEnquiryHref,
  paymentTerms,
  type Offer,
  type Price,
} from "@/data/pricing";

type Tone = "cyan" | "iris";

const toneText = (tone: Tone) => (tone === "iris" ? "text-accent-iris" : "text-accent-cyan");
const toneDot = (tone: Tone) => (tone === "iris" ? "bg-accent-iris" : "bg-accent-cyan");

/**
 * The headline price with its basis spelled out — "From", "Fixed price",
 * "/ month", implementation + managed fee, per employee, or tailored — so a
 * starting price can never be read as a final quotation.
 */
export function PriceTag({ price, tone = "cyan", size = "md" }: { price: Price; tone?: Tone; size?: "md" | "lg" }) {
  const figure = size === "lg" ? "text-4xl md:text-[2.6rem]" : "text-3xl md:text-[2.1rem]";
  const small = `mono text-[11px] uppercase tracking-[0.2em] ${toneText(tone)}`;
  const big = `font-display ${figure} font-bold tracking-tight text-ink`;

  switch (price.kind) {
    case "tailored":
      return (
        <p className="mt-4">
          <span className={small}>Pricing</span>
          <span className="mt-1 block font-display text-2xl font-bold tracking-tight text-ink">Tailored quotation</span>
        </p>
      );
    case "fixed":
      return (
        <p className="mt-4 flex items-baseline gap-2">
          <span className={small}>Fixed</span> <span className={big}>{formatGBP(price.amount)}</span>
        </p>
      );
    case "from":
      return (
        <p className="mt-4 flex items-baseline gap-2">
          <span className={small}>From</span> <span className={big}>{formatGBP(price.amount)}</span>
        </p>
      );
    case "monthly":
    case "from-monthly":
      return (
        <p className="mt-4 flex items-baseline gap-2">
          {price.kind === "from-monthly" && <span className={small}>From</span>}{" "}
          <span className={big}>{formatGBP(price.amount)}</span>
          <span className="text-sm text-ink-muted">/ month</span>
        </p>
      );
    case "setup-monthly":
      return (
        <div className="mt-4">
          <p className="flex items-baseline gap-2">
            <span className={small}>From</span> <span className={big}>{formatGBP(price.setup)}</span>
            <span className="text-sm text-ink-muted">to implement</span>
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            then managed from <span className="font-semibold text-ink">{formatGBP(price.monthly)} / month</span>
          </p>
        </div>
      );
    case "per-employee":
      return (
        <div className="mt-4">
          <p className="flex items-baseline gap-2">
            <span className={small}>From</span> <span className={big}>{formatGBP(price.perEmployeeMonthly)}</span>
            <span className="text-sm text-ink-muted">per employee / month</span>
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Billed annually · minimum {formatGBP(price.minimumAnnual)} a year
          </p>
        </div>
      );
  }
}

export function Bullets({ items, tone = "cyan" }: { items: string[]; tone?: Tone }) {
  return (
    <ul className="mt-3 space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-sm leading-relaxed text-ink-muted">
          <span className={`mt-[0.6rem] h-1 w-1 shrink-0 rounded-full ${toneDot(tone)}`} aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function Disclosure({ title, items, children }: { title: string; items?: string[]; children?: React.ReactNode }) {
  return (
    <details className="group mt-5 rounded-xl border border-line">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 px-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 text-ink-muted transition-transform group-open:rotate-45"
          aria-hidden="true"
        >
          +
        </span>
      </summary>
      <div className="px-4 pb-4">
        {items && <Bullets items={items} />}
        {children}
      </div>
    </details>
  );
}

/**
 * One priced offer. Used on /pricing and on every service page so the
 * figures, inclusions and conditions can never differ between them.
 */
export function OfferCard({
  offer,
  index,
  headingLevel = 3,
  tone = "cyan",
  showPage = false,
  delay = 0,
}: {
  offer: Offer;
  index?: number;
  headingLevel?: 2 | 3;
  tone?: Tone;
  /** Add a "Learn more" link to the offer's own page. */
  showPage?: boolean;
  delay?: number;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <Reveal delay={delay} className="flex">
      <article
        id={offer.anchor}
        aria-labelledby={`${offer.anchor}-title`}
        className="flex flex-1 scroll-mt-28 flex-col rounded-2xl border border-line bg-surface p-7 md:p-8"
      >
        {index !== undefined && <span className="mono text-xs text-ink-faint">{String(index + 1).padStart(2, "0")}</span>}
        <H id={`${offer.anchor}-title`} className={`font-display text-xl font-bold text-ink md:text-2xl ${index !== undefined ? "mt-3" : ""}`}>
          {offer.name}
        </H>
        <PriceTag price={offer.price} tone={tone} />
        <p className="mt-4 text-sm leading-relaxed text-ink-muted md:text-base">{offer.summary}</p>
        <p className="mono mt-6 text-[11px] uppercase tracking-wider text-ink-faint">{offer.includesLabel}</p>
        <Bullets items={offer.includes} tone={tone} />
        {offer.note && (
          <p className={`mt-5 border-l pl-3 text-xs leading-relaxed text-ink-muted ${tone === "iris" ? "border-accent-iris/40" : "border-accent-cyan/40"}`}>
            {offer.note}
          </p>
        )}
        {offer.extras && <Disclosure title="Optional enhancements" items={offer.extras} />}
        {offer.conditions && <Disclosure title={offer.conditions.title} items={offer.conditions.items} />}
        <p className="mono mt-6 text-[11px] uppercase tracking-wider text-ink-faint">
          Payment · <span className="normal-case tracking-normal text-ink-muted">{paymentTerms[offer.payment].label}</span>
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-7">
          <Link
            href={offerEnquiryHref(offer)}
            className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent-cyan hover:text-accent-cyan"
          >
            {offer.cta}
            <span aria-hidden="true">→</span>
          </Link>
          {showPage && (
            <Link href={offer.page} className={`text-sm font-semibold ${toneText(tone)}`}>
              Learn more<span className="sr-only"> about {offer.name}</span> <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </article>
    </Reveal>
  );
}
