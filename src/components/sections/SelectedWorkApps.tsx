import Link from "next/link";
import { featuredProjects } from "@/data/projects";
import { clientWork } from "@/data/clientWork";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { AtmosphereLayer } from "@/components/ui/AtmosphereLayer";
import { ProjectCard } from "@/components/work/ProjectCard";
import { Reveal } from "@/components/ui/Reveal";

/** Published apps, store-verified, in homepage order. */
const HOME_APPS = ["islamquest", "rawdah-cycle", "lumi", "cscs"];

/**
 * 08 — Selected Work & published apps: CatchZone's own apps with their real
 * store links, then routes to client websites and product systems on /work.
 * Labels distinguish CatchZone's own products from client work.
 */
export function SelectedWorkApps() {
  const apps = featuredProjects
    .filter((p) => p.status === "live" && HOME_APPS.includes(p.slug))
    .sort((a, b) => HOME_APPS.indexOf(a.slug) - HOME_APPS.indexOf(b.slug));
  const clients = [...clientWork].sort((a, b) => a.order - b.order).map((c) => c.name);

  return (
    <section id="work" className="relative overflow-x-clip border-t border-line bg-void py-24 md:py-32">
      <AtmosphereLayer tone="cyan" />
      <div className="shell relative z-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            index="08"
            eyebrow="Selected Work"
            title="Real products, live in the stores."
            description="Apps CatchZone designs, builds and operates — published on Google Play and the App Store — alongside client websites and operational platforms."
          />
          <Link
            href="/work"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent-cyan hover:text-accent-cyan md:self-auto"
          >
            View all work <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {apps.map((project, i) => (
            <ProjectCard key={project.slug} project={project} delay={i * 0.05} />
          ))}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Reveal>
            <Link
              href="/work#client-work"
              className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-accent-cyan/40"
            >
              <span className="mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">Client websites</span>
              <span className="mt-2 font-display text-lg font-bold text-ink">{clients.join(" · ")}</span>
              <span className="mt-2 text-sm leading-relaxed text-ink-muted">
                Websites designed and developed for CatchZone clients.
              </span>
              <span className="mt-4 text-sm font-semibold text-accent-cyan">
                See client work <span aria-hidden="true">→</span>
              </span>
            </Link>
          </Reveal>
          <Reveal delay={0.05}>
            <Link
              href="/work#product-systems"
              className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-accent-cyan/40"
            >
              <span className="mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">Product systems</span>
              <span className="mt-2 font-display text-lg font-bold text-ink">
                Seven platforms across events, education, hospitality and logistics
              </span>
              <span className="mt-2 text-sm leading-relaxed text-ink-muted">
                Designed and built by CatchZone to show how we approach each sector’s workflows.
              </span>
              <span className="mt-4 text-sm font-semibold text-accent-cyan">
                Explore the systems <span aria-hidden="true">→</span>
              </span>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
