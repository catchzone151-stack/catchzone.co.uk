import type { Metadata } from "next";
import { CinematicJourney } from "@/components/sections/CinematicJourney";
import { AiAutomation } from "@/components/sections/AiAutomation";
import { SpecialistProducts } from "@/components/sections/SpecialistProducts";
import { WhatWeBuild } from "@/components/sections/WhatWeBuild";
import { SupportStrip } from "@/components/sections/SupportStrip";
import { Ecosystem } from "@/components/sections/Ecosystem";
import { Process } from "@/components/sections/Process";
import { ProjectCTA } from "@/components/sections/ProjectCTA";
import { TeamPreview } from "@/components/team/TeamPreview";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Bespoke Software Development London & UK | CatchZone",
  description: "London-based CatchZone Ltd builds business websites, mobile apps, bespoke software and AI automation for UK businesses. Explore pricing and our work.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      {/* 01–04: the original scroll-controlled journey (IDEA → DESIGN → BUILD →
          SHIP), with art-directed dark and light versions of the same scene. */}
      <CinematicJourney />
      {/* 05–09: the commercial story, in service-hierarchy order. Published apps
          and client work live on /work (linked from 07 and the navigation). */}
      <AiAutomation />
      <SpecialistProducts />
      <WhatWeBuild />
      <SupportStrip />
      <Ecosystem />
      <Process />
      {/* The final chapter: the people behind the work, then the call to build. */}
      <TeamPreview />
      <ProjectCTA />
    </>
  );
}
