import Link from "next/link";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { AtmosphereLayer } from "@/components/ui/AtmosphereLayer";
import { ProductCards } from "@/components/products/ProductCards";

/**
 * 06 — Specialist Products: CatchZone Voice and CatchZone School HR side by
 * side in one compact showcase, each routing to its own pages.
 */
export function SpecialistProducts() {
  return (
    <section id="products" className="relative overflow-x-clip border-t border-line bg-surface py-24 md:py-32">
      <AtmosphereLayer tone="iris" />
      <div className="shell relative z-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            index="06"
            eyebrow="Specialist Products"
            title="Software we build, own and support."
            description="Two CatchZone products solving specific problems — live multilingual conversations, and staff HR for schools."
          />
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent-cyan hover:text-accent-cyan md:self-auto"
          >
            All products <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="mt-14">
          <ProductCards commercial />
        </div>
      </div>
    </section>
  );
}
