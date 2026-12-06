import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { HomeHero } from "@/components/home/HomeHero";
import { Capabilities } from "@/components/home/sections/Capabilities";
import { FeaturedProducts } from "@/components/home/sections/FeaturedProducts";
import { ClientWork } from "@/components/home/sections/ClientWork";
import { OwnedApps } from "@/components/home/sections/OwnedApps";
import { EcosystemMap } from "@/components/home/sections/EcosystemMap";
import { DevelopmentJourney } from "@/components/home/sections/DevelopmentJourney";
import { ClosingCta, MeetCatchZone, WhyCatchZone } from "@/components/home/sections/Closing";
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

/**
 * Homepage, Master Blueprint V2 order (§06). Section 07 (Experience Lab) is
 * omitted until /experience-lab exists, so the page carries no dead links.
 */
export default function HomePage() {
  return (
    <div className={`cz-home ${archivo.variable}`}>
      {/* The global nav and footer use the same family on this page. */}
      <style>{`:root:has(.cz-home){--font-display:${archivo.style.fontFamily};--font-body:${archivo.style.fontFamily};}`}</style>
      <HomeHero />
      <Capabilities />
      <div className="cz-band">
        <FeaturedProducts />
      </div>
      <ClientWork />
      <OwnedApps />
      <div className="cz-band">
        <EcosystemMap />
      </div>
      <DevelopmentJourney />
      <WhyCatchZone />
      <div className="cz-band">
        <MeetCatchZone />
      </div>
      <ClosingCta />
    </div>
  );
}
