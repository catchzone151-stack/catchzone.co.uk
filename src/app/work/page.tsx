import type { Metadata } from "next";
import Link from "next/link";
import { featuredProjects, roadmapCategories } from "@/data/projects";
import { clientWork } from "@/data/clientWork";
import { sortedShowcaseProjects } from "@/data/showcase";
import { ProjectCard } from "@/components/work/ProjectCard";
import { ClientWorkCard } from "@/components/work/ClientWorkCard";
import { ShowcaseCard } from "@/components/showcase/ShowcaseCard";
import { DeviceFrame } from "@/components/showcase/DeviceFrame";
import { Reveal } from "@/components/ui/Reveal";
import { pageMetadata } from "@/lib/seo";
import { accentTextVars } from "@/lib/accessibleColor";

export const metadata: Metadata = pageMetadata({
  title: "Our Work — Software Case Studies | CatchZone",
  description: "Business systems, platforms and apps designed and built by CatchZone — from operational systems and client websites to CatchZone’s own products.",
  path: "/work",
});

export default function WorkPage() {
  // Live apps in the owner-approved order (IslamQuest last; no separate featured hero).
  const LIVE_ORDER = ["lumi", "rawdah-cycle", "islamquest"];
  const live = featuredProjects
    .filter((p) => p.status === "live")
    .sort((a, b) => LIVE_ORDER.indexOf(a.slug) - LIVE_ORDER.indexOf(b.slug));
  const productLab = featuredProjects.filter((p) => p.status === "product-lab");
  const inDevelopment = featuredProjects.filter((p) => p.status === "in-development");
  const sortedClientWork = [...clientWork].sort((a, b) => a.order - b.order);

  const [foundryLane, ...otherSystems] = sortedShowcaseProjects;
  const foundryAccent = foundryLane
    ? {
        chassis: [foundryLane.accent.primary, "#050506"] as [string, string],
        ring: foundryLane.accent.ring,
        glow: foundryLane.accent.glow,
      }
    : null;
  const foundryCover = foundryLane?.images[0];

  return (
    <div className="pt-32">
      {/* 1. Product Systems — the opening content section. Foundry Lane
          Events follows immediately so a visitor sees real work in the
          first viewport, never a standalone text-only intro hero. */}
      {foundryLane && foundryAccent && foundryCover && (
        <section id="product-systems" className="scroll-mt-24 border-b border-line pb-20 pt-4 md:pb-28 md:pt-8">
          <div className="shell">
            <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">
              Product Systems
            </p>
            <h1 className="mt-4 max-w-2xl font-display text-2xl font-bold text-ink md:text-3xl">
              Platforms, dashboards and connected software designed around real-world workflows.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted md:text-base">
              Seven illustrative systems across events, education, training,
              hospitality, recruitment and logistics — designed and built by
              CatchZone, with fictional organisations and sample data, to show
              how we approach each sector&apos;s workflows.
            </p>

            <div className="mt-14 md:mt-16">
              <p
                className="sc-accent-text mono text-xs uppercase tracking-[0.25em]"
                style={accentTextVars(foundryLane.accent.accent)}
              >
                {foundryLane.category}
              </p>
              <h2 className="mt-4 max-w-3xl font-display text-3xl font-bold text-ink md:text-5xl">
                {foundryLane.tagline}
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted">
                {foundryLane.name}
              </p>
              <div className="mt-8">
                <Link
                  href={`/work/${foundryLane.slug}`}
                  className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan"
                >
                  View System
                </Link>
              </div>
              <DeviceFrame
                kind={foundryLane.cardFrame}
                src={foundryCover.src}
                alt={foundryCover.alt}
                accent={foundryAccent}
                className="mx-auto mt-16 max-w-[1040px]"
                sizes="(min-width: 1024px) 1000px, 100vw"
                priority
              />
            </div>
          </div>
        </section>
      )}

      {/* 2. The other six product systems */}
      {otherSystems.length > 0 && (
        <section className="border-b border-line py-16 md:py-20">
          <div className="shell">
            <h2 className="font-display text-xl font-bold text-ink md:text-2xl">
              More product systems, shaped around day-to-day operations.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
              Training, hospitality, recruitment, logistics and operational
              workflows turned into connected software systems — a sample of
              what CatchZone builds, not a limit on it.
            </p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {otherSystems.map((project, i) => (
                <ShowcaseCard key={project.slug} project={project} delay={i * 0.05} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. CatchZone-owned apps — heading, then the Live grid (IslamQuest is
          the last Live card; its full case study stays at /work/islamquest). */}
      <section id="apps" className="scroll-mt-24 overflow-x-clip pb-16 pt-24 md:pb-20 md:pt-32">
        <div className="shell">
          <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">
            CatchZone Products
          </p>
          <h2 className="mt-4 max-w-2xl font-display text-2xl font-bold text-ink md:text-3xl">
            Real apps, designed, built and operated by CatchZone.
          </h2>
        </div>
      </section>

      {live.length > 0 && (
        <section className="pb-16 md:pb-20">
          <div className="shell">
            <h2 className="font-display text-xl font-bold text-ink">Live</h2>
            <div className={`mt-8 grid gap-6 sm:grid-cols-2 ${live.length % 3 === 0 ? "lg:grid-cols-3" : "xl:grid-cols-4"}`}>
              {live.map((project, i) => (
                <ProjectCard key={project.slug} project={project} delay={i * 0.06} />
              ))}
            </div>
          </div>
        </section>
      )}

      {inDevelopment.length > 0 && (
        <section className="pb-16 md:pb-20">
          <div className="shell">
            <h2 className="font-display text-xl font-bold text-ink">
              In Development
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {inDevelopment.map((project, i) => (
                <ProjectCard key={project.slug} project={project} delay={i * 0.06} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-b border-line bg-surface py-16 md:py-20">
        <div className="shell">
          <h2 className="font-display text-xl font-bold text-ink">
            Future / Product Lab
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Category hubs already reserved for upcoming CatchZone products —
            labelled as roadmap, ahead of a full case study.
          </p>
          {productLab.length > 0 && (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {productLab.map((project, i) => (
                <ProjectCard key={project.slug} project={project} delay={i * 0.06} />
              ))}
            </div>
          )}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {roadmapCategories.map((category, i) => (
              <Reveal
                key={category.name}
                delay={i * 0.04}
                className="rounded-xl border border-line bg-void p-5"
              >
                <Link href={`/work/product-lab/${category.slug}`} className="block">
                  <h3 className="text-sm font-semibold text-ink">
                    {category.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                    {category.description}
                  </p>
                  <span className="mt-3 inline-block text-xs font-medium text-accent-cyan">
                    Open category →
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Real client / delivered web work — last */}
      {sortedClientWork.length > 0 && (
        <section id="client-work" className="scroll-mt-24 py-16 md:py-20">
          <div className="shell space-y-20">
            <div>
              <p className="mono text-xs uppercase tracking-[0.25em] text-accent-cyan">
                Client Websites
              </p>
              <h2 className="mt-3 font-display text-xl font-bold text-ink md:text-2xl">
                Websites and digital experiences built for clients.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
                Customer-facing websites and web experiences designed and
                engineered with the same attention to clarity, performance
                and presentation.
              </p>
            </div>
            {sortedClientWork.map((project) => (
              <ClientWorkCard key={project.slug} project={project} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
