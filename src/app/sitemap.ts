import type { MetadataRoute } from "next";
import { projects } from "@/data/projects";
import { showcaseProjects } from "@/data/showcase";

const siteUrl = "https://catchzone.co.uk";

/**
 * Indexable public routes with the date their CONTENT last meaningfully
 * changed (from git history) — not the build time. Update a date only when
 * the page's visible content changes. Product Lab concept pages and /apps/*
 * legacy pages are intentionally excluded (noindex).
 */
const COMMERCIAL_2027 = "2026-12-07";

const staticRoutes: [route: string, lastModified: string][] = [
  ["", COMMERCIAL_2027],
  ["/services", COMMERCIAL_2027],
  ["/services/ai-automation", COMMERCIAL_2027],
  ["/services/ai-assistants", COMMERCIAL_2027],
  ["/services/ai-receptionists", COMMERCIAL_2027],
  ["/services/digital-concierge", COMMERCIAL_2027],
  ["/services/maintenance", COMMERCIAL_2027],
  ["/services/apps", COMMERCIAL_2027],
  ["/services/web", COMMERCIAL_2027],
  ["/services/systems", COMMERCIAL_2027],
  ["/pricing", COMMERCIAL_2027],
  ["/products", COMMERCIAL_2027],
  ["/voice", COMMERCIAL_2027],
  ["/voice/languages", COMMERCIAL_2027],
  ["/voice/business", COMMERCIAL_2027],
  ["/school-hr", COMMERCIAL_2027],
  ["/work", COMMERCIAL_2027],
  ["/about", COMMERCIAL_2027],
  ["/careers", "2026-11-15"],
  ["/start-a-project", COMMERCIAL_2027],
  ["/privacy", COMMERCIAL_2027],
];

/** Case studies and showcase systems: last content change in projects.ts / showcase.ts. */
const WORK_LAST_MODIFIED = "2026-10-07";
/** Case studies whose visible content changed since (store links, iOS status, pricing note). */
const WORK_UPDATED: Record<string, string> = {
  lumi: COMMERCIAL_2027,
  cscs: COMMERCIAL_2027,
  "rawdah-cycle": COMMERCIAL_2027,
};

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries = staticRoutes.map(([route, lastModified]) => ({
    url: `${siteUrl}${route}`,
    lastModified,
  }));

  const projectEntries = [
    ...projects.map((project) => ({
      url: `${siteUrl}/work/${project.slug}`,
      lastModified: WORK_UPDATED[project.slug] ?? WORK_LAST_MODIFIED,
    })),
    // Showcase systems gained their "illustrative showcase" note in the 2027 update.
    ...showcaseProjects.map((project) => ({ url: `${siteUrl}/work/${project.slug}`, lastModified: COMMERCIAL_2027 })),
  ];

  return [...staticEntries, ...projectEntries];
}
