import type { Metadata } from "next";
import { ServiceQuestions } from "@/components/services/ServiceQuestions";
import { services } from "@/data/services";
import { ServiceHero } from "@/components/work/ServiceHero";
import { ServiceBody } from "@/components/work/ServiceBody";
import { OfferCard } from "@/components/pricing/OfferCard";
import { Reveal } from "@/components/ui/Reveal";
import { formatPrice, offerById, offersIn } from "@/data/pricing";
import { breadcrumbJsonLd, jsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";
import Link from "next/link";
import { AccordionGroup } from "@/components/ui/AccordionGroup";

const service = services.find((s) => s.slug === "web")!;

export const metadata: Metadata = pageMetadata({
  title: "Business Website Design & Development London | CatchZone",
  description: `Website health checks (${formatPrice(offerById("website-health-check")!.price)}), essential business websites (${formatPrice(offerById("essential-website")!.price).toLowerCase()}) and bespoke websites and web platforms — fast, accessible and built around your brand.`,
  path: "/services/web",
});

export default function WebServicePage() {
  return (
    <div>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: jsonLd([
            serviceJsonLd({ name: service.name, description: service.description, path: "/services/web", outputs: service.outputs }),
            breadcrumbJsonLd([["Services", "/services"], [service.shortName, "/services/web"]]),
          ]),
        }}
      />
      <ServiceHero service={service} coreState="web" />

      {/* Website options — from a health check to a bespoke build */}
      <section id="options" className="scroll-mt-24 border-b border-line py-16 md:py-24" aria-labelledby="options-title">
        <div className="shell">
          <Reveal className="max-w-2xl">
            <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">Website options</p>
            <h2 id="options-title" className="mt-3 font-display text-2xl font-bold leading-tight text-ink md:text-4xl">
              Start where your website is today.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-muted">
              Already have a website? Start with a health check. Need a professional site quickly? An Essential
              Business Website. Want a website that sets you apart? A Professional Bespoke Website.
            </p>
          </Reveal>
          <AccordionGroup name="web-pricing" className="mt-10 grid gap-5 md:grid-cols-2">
            {offersIn("websites").map((offer, i) => (
              <OfferCard key={offer.id} offer={offer} delay={(i % 2) * 0.05} />
            ))}
          </AccordionGroup>
          <p className="mt-8 text-sm text-ink-muted">
            Keep it running smoothly with a{" "}
            <Link href="/services/maintenance" className="font-semibold text-accent-cyan">
              care plan from {formatPrice(offerById("essential-care")!.price)}
            </Link>
            , or add an{" "}
            <Link href="/services/ai-assistants" className="font-semibold text-accent-cyan">
              AI website assistant
            </Link>
            .
          </p>
        </div>
      </section>

      <ServiceBody service={service} accent="cyan" />

      <section className="border-t border-line bg-surface py-16 text-center md:py-20">
        <div className="shell">
          <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">
            This Very Site
          </p>
          <h2 className="mt-3 font-display text-xl font-bold text-ink md:text-2xl">
            Everything on catchzone.co.uk is our own build
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
            The composition, motion and spatial work you&apos;re looking at
            right now — the dimensional hero, the reconfiguring system
            behind this page — is the same engineering discipline we bring
            to a client web platform.
          </p>
        </div>
      </section>
      <ServiceQuestions topic="web" />
    </div>
  );
}
