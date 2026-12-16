import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/apps/villagefront/invite/", "/apps/villagefront/recover"],
      },
    ],
    sitemap: "https://catchzone.co.uk/sitemap.xml",
  };
}
