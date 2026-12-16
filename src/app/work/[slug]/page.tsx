import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { projects, STATUS_LABEL, type ProjectStatus } from "@/data/projects";
import { showcaseProjects } from "@/data/showcase";
import { ShowcaseProjectPage } from "@/components/showcase/ShowcaseProjectPage";
import { Reveal } from "@/components/ui/Reveal";
import { MagneticLink } from "@/components/ui/MagneticLink";
import { ScreenCascade } from "@/components/work/ScreenCascade";
import { BannerShowcase } from "@/components/work/BannerShowcase";
import { BrandDeviceArt } from "@/components/work/BrandDeviceArt";
import {
  IslamQuestCinema,
  IslamQuestScreenGrid,
} from "@/components/work/IslamQuestShowcase";
import { StoreBadges } from "@/components/work/StoreBadges";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import { VillageFrontOverview } from "@/components/villagefront/VillageFrontOverview";

function WorkBreadcrumbJsonLd({ name, slug }: { name: string; slug: string }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd([["Work", "/work"], [name, `/work/${slug}`]])) }}
    />
  );
}

const STATUS_BADGE_STYLE: Record<ProjectStatus, string> = {
  live: "border-accent-cyan/30 text-accent-cyan",
  "in-development": "border-accent-iris/30 text-accent-iris",
  "product-lab": "border-ink/20 text-ink-faint",
};

// CatchZone products (`projects`) and the seven showcase systems
// (`showcaseProjects`) share the /work/[slug] namespace; slugs are unique
// across both lists.
export function generateStaticParams() {
  return [...projects, ...showcaseProjects].map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "villagefront") {
    return pageMetadata({
      title: "VillageFront Family Calendar & Organisation App | CatchZone",
      description: "Explore VillageFront, a planned shared calendar, family inbox and household coordination app with reviewable AI suggestions and optional care organisation.",
      path: "/work/villagefront",
      image: {
        url: "/villagefront/assets/share.jpg",
        width: 1200,
        height: 630,
        alt: "VillageFront wordmark with an illustrated village of homes and trees",
      },
    });
  }
  const showcase = showcaseProjects.find((p) => p.slug === slug);
  if (showcase) {
    return pageMetadata({
      title: `${showcase.name} — ${showcase.category} | CatchZone`,
      description: showcase.tagline,
      path: `/work/${showcase.slug}`,
    });
  }
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  return pageMetadata({
    title: `${project.title} | CatchZone`,
    description: project.shortDescription,
    path: `/work/${project.slug}`,
  });
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "villagefront") return <VillageFrontOverview />;
  const showcase = showcaseProjects.find((p) => p.slug === slug);
  if (showcase)
    return (
      <>
        <WorkBreadcrumbJsonLd name={showcase.name} slug={showcase.slug} />
        <ShowcaseProjectPage project={showcase} />
      </>
    );

  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const isIslamQuest = project.slug === "islamquest";
  const allShots = project.screenshots ?? [];
  const cascadeShots = allShots.filter((_, i) => i % 2 === 0).slice(0, 4);
  const hasDepth = Boolean(project.challenge || project.build);
  const hasSidebar = Boolean(
    project.capabilities.length || project.platforms?.length || project.technicalHighlights?.length,
  );

  return (
    <div className="pt-32">
      {project.status !== "product-lab" && <WorkBreadcrumbJsonLd name={project.title} slug={project.slug} />}
      <section className="border-b border-line pb-16">
        <div className="shell">
          <p className="mono text-xs">
            <Link href="/work" className="text-ink-muted underline decoration-white/25 underline-offset-4 hover:text-ink hover:decoration-white/60">
              Work
            </Link>
            <span className="text-ink-faint"> / </span>
            <span className="text-ink-muted">{project.title}</span>
          </p>

          <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
            <div>
              <h1 className="font-display text-4xl font-bold text-ink md:text-5xl">
                {project.title}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
                {project.shortDescription}
              </p>
            </div>
            <span
              className={`mono shrink-0 rounded-full border px-4 py-2 text-xs uppercase tracking-wider ${STATUS_BADGE_STYLE[project.status]}`}
            >
              {STATUS_LABEL[project.status]}
            </span>
          </div>

          <div className="mt-8 flex flex-wrap items-start gap-6">
            <StoreBadges playStoreUrl={project.playStoreUrl} appStoreUrl={project.appStoreUrl} appName={project.title} iosNote={project.iosNote} />
            {project.internalUrl && (
              <Link
                href={project.internalUrl}
                className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-ink/40"
              >
                View product page
              </Link>
            )}
          </div>
        </div>
      </section>

      {isIslamQuest ? (
        <IslamQuestCinema />
      ) : cascadeShots.length >= 2 ? (
        <section className="overflow-hidden py-16">
          <div className="shell">
            <ScreenCascade
              images={cascadeShots}
              alt={project.title}
              accent={project.accent}
              className="min-h-[440px] md:min-h-[520px]"
            />
          </div>
        </section>
      ) : project.heroAsset ? (
        <section className="py-16">
          <div className="shell">
            <BannerShowcase
              src={project.heroAsset}
              alt={`${project.title} product overview`}
              accent={project.accent}
              className="max-w-3xl"
            />
          </div>
        </section>
      ) : project.accent && project.brandGlyph ? (
        <section className="py-16">
          <div className="shell">
            <BrandDeviceArt
              title={project.title}
              statusLabel={
                project.status === "live"
                  ? project.appStoreUrl
                    ? "Live on Google Play & App Store"
                    : "Live on Google Play"
                  : STATUS_LABEL[project.status]
              }
              accent={project.accent}
              glyph={project.brandGlyph}
              className="min-h-[420px]"
            />
          </div>
        </section>
      ) : (
        <section className="py-16">
          <div className="shell">
            <Reveal className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/40 p-10 text-center">
              <p className="mono text-xs uppercase tracking-[0.25em] text-ink-faint">
                {STATUS_LABEL[project.status]}
              </p>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
                This product hasn&apos;t been publicly detailed yet. We&apos;d
                rather leave this page honest than fill it with placeholder
                screens.
              </p>
            </Reveal>
          </div>
        </section>
      )}

      {(hasDepth || hasSidebar) && (
        <section className="pb-16">
          <div
            className={`shell grid gap-12 ${hasDepth && hasSidebar ? "md:grid-cols-[1.1fr_0.9fr]" : ""}`}
          >
            {hasDepth && (
              <div className="space-y-10">
                {project.challenge && (
                  <Reveal>
                    <h2 className="font-display text-xl font-bold text-ink">
                      The Challenge
                    </h2>
                    <p className="mt-3 text-base leading-relaxed text-ink-muted">
                      {project.challenge}
                    </p>
                  </Reveal>
                )}
                {project.build && (
                  <Reveal>
                    <h2 className="font-display text-xl font-bold text-ink">
                      The Build
                    </h2>
                    <p className="mt-3 text-base leading-relaxed text-ink-muted">
                      {project.build}
                    </p>
                  </Reveal>
                )}
              </div>
            )}

            {hasSidebar && (
              <div className="space-y-8">
                {project.capabilities.length > 0 && (
                  <Reveal className="rounded-2xl border border-line bg-surface p-6">
                    <h2 className="mono text-xs uppercase tracking-wider text-ink-faint">
                      Capabilities
                    </h2>
                    <ul className="mt-4 space-y-2.5">
                      {project.capabilities.map((cap) => (
                        <li
                          key={cap}
                          className="flex items-start gap-2 text-sm text-ink-muted"
                        >
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent-cyan" />
                          {cap}
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                )}

                {project.platforms && (
                  <Reveal className="rounded-2xl border border-line bg-surface p-6">
                    <h2 className="mono text-xs uppercase tracking-wider text-ink-faint">
                      Platforms
                    </h2>
                    <ul className="mt-4 space-y-2">
                      {project.platforms.map((platform) => (
                        <li key={platform} className="text-sm text-ink-muted">
                          {platform}
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                )}

                {project.technicalHighlights && (
                  <Reveal className="rounded-2xl border border-line bg-surface p-6">
                    <h2 className="mono text-xs uppercase tracking-wider text-ink-faint">
                      Technical Highlights
                    </h2>
                    <ul className="mt-4 space-y-2">
                      {project.technicalHighlights.map((item) => (
                        <li key={item} className="text-sm text-ink-muted">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {project.screenshots && project.screenshots.length > 0 && (
        <section className="border-t border-line bg-surface py-16">
          <div className="shell">
            <h2 className="font-display text-xl font-bold text-ink">
              All Screens
            </h2>
            {isIslamQuest ? (
              <div className="mt-12">
                <IslamQuestScreenGrid />
              </div>
            ) : (
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {project.screenshots.map((shot, i) => (
                <Reveal
                  key={shot}
                  delay={i * 0.03}
                  className="overflow-hidden rounded-xl border border-line"
                >
                  <Image
                    src={shot}
                    alt={`${project.title} screenshot ${i + 1}`}
                    width={400}
                    height={800}
                    sizes="(min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
                    className="w-full object-cover"
                  />
                </Reveal>
              ))}
            </div>
            )}
          </div>
        </section>
      )}

      <section className="border-t border-line py-16 text-center">
        <div className="shell">
          <h2 className="font-display text-xl font-bold text-ink md:text-2xl">
            Have a similar build in mind?
          </h2>
          <div className="mt-6 flex justify-center">
            <MagneticLink
              href="/start-a-project"
              className="rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan"
            >
              Start a Project
            </MagneticLink>
          </div>
        </div>
      </section>
    </div>
  );
}
