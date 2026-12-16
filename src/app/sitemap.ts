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
/** Final polish pass: pages whose visible content changed (homepage, pricing VAT note, AI copy, /work, CSCS). */
const FINAL_POLISH = "2026-12-08";

const staticRoutes: [route: string, lastModified: string][] = [
  ["", FINAL_POLISH],
  ["/services", COMMERCIAL_2027],
  ["/services/ai-automation", FINAL_POLISH],
  ["/services/ai-assistants", FINAL_POLISH],
  ["/services/ai-receptionists", FINAL_POLISH],
  ["/services/digital-concierge", COMMERCIAL_2027],
  ["/services/maintenance", COMMERCIAL_2027],
  ["/services/apps", COMMERCIAL_2027],
  ["/services/web", COMMERCIAL_2027],
  ["/services/systems", COMMERCIAL_2027],
  ["/pricing", FINAL_POLISH],
  ["/products", COMMERCIAL_2027],
  ["/voice", COMMERCIAL_2027],
  ["/voice/languages", COMMERCIAL_2027],
  ["/voice/business", COMMERCIAL_2027],
  ["/school-hr", COMMERCIAL_2027],
  ["/work", FINAL_POLISH],
  ["/about", COMMERCIAL_2027],
  ["/careers", "2026-11-15"],
  ["/start-a-project", COMMERCIAL_2027],
  ["/privacy", COMMERCIAL_2027],
  ["/work/villagefront", "2026-12-16"],
  ["/villagefront/maple", "2026-12-16"],
  ["/apps/villagefront/privacy", "2026-12-16"],
  ["/apps/villagefront/terms", "2026-12-16"],
  ["/apps/villagefront/support", "2026-12-16"],
  ["/apps/villagefront/data-deletion", "2026-12-16"],
  ["/apps/villagefront/pricing", "2026-12-16"],
];

/** Case studies and showcase systems: last content change in projects.ts / showcase.ts. */
const WORK_LAST_MODIFIED = "2026-10-07";
/** Case studies whose visible content changed since (store links, iOS status, pricing note). */
const WORK_UPDATED: Record<string, string> = {
  lumi: COMMERCIAL_2027,
  cscs: FINAL_POLISH,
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
