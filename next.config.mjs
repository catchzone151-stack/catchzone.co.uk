/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: false,
  },
  images: {
    // Next 14.2.35 (the latest patched 14.x release) still carries an
    // unpatched AVIF-related RCE in its built-in Image Optimization API
    // (GHSA-2xp9-vwfh-vxw4) — see docs/IMPLEMENTATION_NOTES.md for why a
    // framework upgrade isn't safely available yet. Restricting next/image
    // output to WebP (no AVIF encode/decode path) closes that specific
    // attack surface without needing the framework bump.
    formats: ["image/webp"],
  },
  async redirects() {
    return [
      {
        source: "/index.html",
        destination: "/",
        permanent: true,
      },
      // Legacy static app landing pages superseded by modern /work/* case
      // studies — see docs/IMPLEMENTATION_NOTES.md "Legacy route redirects".
      // Only these three have a modern equivalent; the ~35 other /apps/*
      // exam-prep placeholder pages are left reachable (no /work page exists
      // for them yet) and are not redirected.
      { source: "/apps/islamquest", destination: "/work/islamquest", permanent: true },
      { source: "/apps/islamquest/", destination: "/work/islamquest", permanent: true },
      { source: "/apps/lumi", destination: "/work/lumi", permanent: true },
      { source: "/apps/lumi/", destination: "/work/lumi", permanent: true },
      { source: "/apps/cscs-citb-hse", destination: "/work/cscs", permanent: true },
      { source: "/apps/cscs-citb-hse/", destination: "/work/cscs", permanent: true },
    ];
  },
  // VillageFront's family pages are light, static and framework-free, so a
  // helper on an old phone is not sent through the CatchZone intro.
  async rewrites() {
    return [
      { source: "/villagefront/maple", destination: "/villagefront/maple/index.html" },
      { source: "/villagefront/job", destination: "/villagefront/job/index.html" },
    ];
  },
  async headers() {
    return [
      {
        source: "/villagefront/job",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src https://cifnoqsssdahkgxbbkdw.supabase.co; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
          },
        ],
      },
      {
        source: "/apps/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
};

export default nextConfig;
