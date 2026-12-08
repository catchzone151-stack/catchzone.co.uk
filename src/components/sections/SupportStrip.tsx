import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { formatPrice, offerById, type OfferId } from "@/data/pricing";

const ITEMS: { id: OfferId; label: string; body: string; href: string }[] = [
  {
    id: "website-health-check",
    label: "Website Health Check",
    body: "A clear, prioritised report on the website you already have.",
    href: "/services/web#website-health-check",
  },
  {
    id: "essential-website",
    label: "Essential Business Website",
    body: "A professional, fast website for a business that needs to be found.",
    href: "/services/web#essential-website",
  },
  {
    id: "essential-care",
    label: "Care plans",
    body: "Monitoring, updates, backup checks and support time every month.",
    href: "/services/maintenance",
  },
];

/**
 * Closes section 07: the entry points into websites and managed support,
 * so the pinned capabilities sequence ends with clear, affordable next steps,
 * plus a quiet route to the portfolio (published apps and client work).
 */
export function SupportStrip() {
  return (
    <section aria-labelledby="support-strip-title" className="relative border-t border-line bg-void py-14 md:py-16">
      <div className="shell">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="support-strip-title" className="mono text-xs uppercase tracking-[0.2em] text-ink-faint">
            Start with what you have
          </h2>
          <Link
            href="/work"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted transition-colors hover:text-accent-cyan"
          >
            View our work <span aria-hidden="true">→</span>
          </Link>
        </div>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {ITEMS.map((item, i) => {
            const offer = offerById(item.id)!;
            const price = formatPrice(offer.price);
            return (
              <Reveal as="li" key={item.id} delay={i * 0.05} className="flex">
                <Link
                  href={item.href}
                  className="group flex flex-1 flex-col rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-accent-cyan/40"
                >
                  <span className="flex items-baseline justify-between gap-4">
                    <span className="font-display text-lg font-bold text-ink">{item.label}</span>
                    <span className="mono whitespace-nowrap text-xs text-accent-cyan">
                      {item.id === "essential-care" ? `from ${price}` : price}
                    </span>
                  </span>
                  <span className="mt-2 text-sm leading-relaxed text-ink-muted">{item.body}</span>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
