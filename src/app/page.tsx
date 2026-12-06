import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { HomeHero } from "@/components/home/HomeHero";
import { pageMetadata } from "@/lib/seo";
import "@/components/home/home.css";

/* Architectural grotesque with a width axis: the homepage's single family. */
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

export const metadata: Metadata = pageMetadata({
  title: "CatchZone — Bespoke Software Development Company UK",
  description: "CatchZone Ltd is a UK bespoke software development company building apps, web platforms and business systems — and the team behind CatchZone Voice and School HR.",
  path: "/",
});

export default function HomePage() {
  return (
    <div className={`cz-home ${archivo.variable}`}>
      {/* The global nav and footer use the same family on this page. */}
      <style>{`:root:has(.cz-home){--font-display:${archivo.style.fontFamily};--font-body:${archivo.style.fontFamily};}`}</style>
      <HomeHero />
      <div id="what-we-engineer" style={{ height: "100vh" }} />
    </div>
  );
}
