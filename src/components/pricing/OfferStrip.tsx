import Link from "next/link";
import { OfferCard } from "@/components/pricing/OfferCard";
import { Reveal } from "@/components/ui/Reveal";
import { offerById, type OfferId } from "@/data/pricing";
import { AccordionGroup } from "@/components/ui/AccordionGroup";

/** A compact "Pricing" band for existing service pages, fed by the central catalogue. */
export function OfferStrip({
  ids,
  title,
  intro,
  tone = "cyan",
}: {
  ids: OfferId[];
  title: string;
  intro?: string;
  tone?: "cyan" | "iris";
}) {
  const list = ids.map((id) => offerById(id)!);
  return (
    <section id="pricing" className="scroll-mt-24 border-b border-line py-16 md:py-20" aria-labelledby="offer-strip-title">
      <div className="shell">
        <Reveal className="max-w-2xl">
          <p className={`mono text-xs uppercase tracking-[0.25em] ${tone === "iris" ? "text-accent-iris" : "text-accent-cyan"}`}>Pricing</p>
          <h2 id="offer-strip-title" className="mt-3 font-display text-2xl font-bold leading-tight text-ink md:text-3xl">
            {title}
          </h2>
          {intro && <p className="mt-4 text-base leading-relaxed text-ink-muted">{intro}</p>}
        </Reveal>
        <AccordionGroup name="offer-strip" className={`mt-10 grid gap-5 ${list.length > 1 ? "md:grid-cols-2" : "max-w-2xl"}`}>
          {list.map((offer, i) => (
            <OfferCard key={offer.id} offer={offer} tone={tone} delay={(i % 2) * 0.05} />
          ))}
        </AccordionGroup>
        <p className="mt-8 text-sm text-ink-muted">
          Combining services?{" "}
          <Link href="/pricing#better-together" className="font-semibold text-accent-cyan">
            See Better Together starting prices →
          </Link>
        </p>
      </div>
    </section>
  );
}
