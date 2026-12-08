import { projects } from "@/data/projects";

export const downloadSlugs = ["islamquest", "rawdah"] as const;
export type DownloadSlug = (typeof downloadSlugs)[number];

/** Reuse the official listings already used by the existing case studies. */
export function downloadApp(slug: string) {
  if (!(downloadSlugs as readonly string[]).includes(slug)) return null;
  const project = projects.find((p) => p.slug === (slug === "rawdah" ? "rawdah-cycle" : slug));
  if (!project?.appStoreUrl || !project.playStoreUrl) {
    throw new Error("Official download listings are missing");
  }
  return {
    name: project.title,
    appStoreUrl: project.appStoreUrl,
    playStoreUrl: project.playStoreUrl,
    caseStudyUrl: `/work/${project.slug}`,
  };
}
