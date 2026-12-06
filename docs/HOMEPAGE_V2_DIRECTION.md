# Homepage V2: visual direction and progress

Branch: `claude/catchzone-premium-v2` (not production). Scope of this pass: the homepage only, built to the
Master Blueprint V2 (§04–§06, §21–§22). Other pages are unchanged until the owner approves this direction.

## Direction: "Precision engineering, exhibited"

The site presents CatchZone's work the way a product is lit in a gallery: one architectural object in a pool of
light, real materials, and plain, confident type around it. The memorable thing is the hero; everything after it
is quiet and disciplined.

| Reference | What we took (principle, not design) |
|---|---|
| lusion.co | A single, physically lit 3D object as the opening statement; craft visible in materials and light |
| apple.com/airpods-pro | Scroll as a short narrative: the object turns to show its hardware, then the story widens |
| linear.app | Restraint: near-black neutrals, one accent, precise type, generous spacing |
| activetheory.net | Depth and occlusion that make a flat screen feel like a window (site refuses headless browsers; studied from known work) |
| stripe.com | Commercial clarity: every section names what is sold and gives one clear action |

## What is built

- **01 Hero** (`src/components/home/HomeHero.tsx`, `hero/`): a titanium-framed portal recessed into a plaster
  wall; a PBR phone leans out through the frame plane (part in the recess, part past the frame), lit by a
  gallery spotlight with soft shadows on the wall. The fictional operations app's state changes (a booking
  moves from "Needs approval" to "Confirmed") and two cards leave the screen toward the viewer, crossing the
  frame edge. First natural scroll: the phone turns to show its titanium side and camera, then the portal
  widens into the connected system (browser dashboard, website, database and automations, with connection
  lines). Copy, CTAs and bypass links are semantic DOM and usable at first paint.
- **02–11**: capabilities (four bays with CSS-3D objects, no extra WebGL), School HR then Voice (original logos,
  sample data), Blossom then FDE (real captures in dimensional browser frames), IslamQuest device gallery and
  app rows with verified statuses, interactive ecosystem map (From £18,000 with the scope note), scroll-driven
  Idea/Design/Build/Ship artboard with click navigation, four pillars, team sculptures with the digital-identity
  disclosure, closing CTA.
- **Omitted on purpose:** §06 section 07 (Experience Lab) until `/experience-lab` exists; links to
  `/services/ecosystems` and `/services/immersive` until those routes exist (the ecosystem bay links to the
  on-page map and pricing instead). No dead links.

## Tokens

Dark ground `#090D0C`, raised `#0F1513`, surface `#141C19`, line `#26332F`, ink `#F3F7F5`, ink-2 `#A7B4AF`,
signal `#3CF0C0`, brand gradient `#14FBC3 → #24FAFB → #4ABAFC`. Light (porcelain studio, not an inversion):
ground `#F1F5F3`, raised `#FFFFFF`, line `#D3DDD9`, ink `#12211A`, ink-2 `#4A5A54`, accessible green `#0B7A63`
(≥4.5:1 on ground). One family: Archivo (SIL OFL) using its width axis for display (wdth 106–112) and normal
width for text. Everything is scoped to `.cz-home`; the global nav and footer pick up the same neutrals and font
on the homepage only.

## Engineering

- One WebGL canvas (R3F 9, three r170, drei 10), `frameloop="demand"`: it renders during the entrance, while
  scrolling the hero, and while pointer parallax settles; otherwise it is idle. It stops entirely off screen.
- Poster-first: theme- and layout-specific stills (`public/home/hero/`) paint immediately; the scene loads after
  idle and fades in over them. Reduced motion, no WebGL, low-power devices and context loss keep the poster.
- GSAP drives the one entrance timeline and the scrubbed scroll progress (native scrolling, sticky stage, no
  wheel interception). three.js, R3F, drei and GSAP are only in the lazy hero chunk.
- Lab numbers (production build, local Chromium/SwiftShader, not field data): LCP is the H1 at ~150–180 ms,
  CLS 0, homepage First Load JS 118 kB (gzip, Next build output); the hero chunk (~1.2 MB uncompressed) arrives
  after idle. No horizontal overflow at 390, 768, 1024 or 1440.

## Checks run

`npm run typecheck`, `npm run lint`, `npm test` (15/15), `npm run build`; Playwright captures at 1440×900,
1024×900 and 390×844 in both themes, reduced motion, and four hero scroll positions.

## Known gaps / next steps (after approval)

- The old homepage assertions in `scripts/team/qa-browser.mjs` and `scripts/school-hr/qa-browser.mjs`
  (e.g. "no School HR feature on the homepage", the old team-preview heading) describe the previous brief and
  will fail against V2; update them when the direction is approved.
- The global nav, footer and the old fonts (Syne, Plus Jakarta Sans, JetBrains Mono) are still loaded site-wide;
  restyling the nav (§03) and retiring unused fonts belongs to the site-wide pass.
- Frame rates were not measured (SwiftShader is CPU). Check on a real phone and a mid-range laptop.
- Procedural asset ceiling: see `docs/ASSET_MANIFEST.md` ASSET-017.
- Old homepage components (`CinematicJourney`, `SelectedWork`, `WhatWeBuild`, `Ecosystem`, `Process`,
  `TeamPreview`, `ProjectCTA`) are no longer used by `/` but are kept until approval.
