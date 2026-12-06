# CatchZone — Asset Manifest

This document lists every visual asset the redesign currently runs on
procedurally-generated or placeholder material, and what would need to be
produced to replace it before this is treated as final production art. The
site is fully functional without any of these — nothing here blocks launch.

Status legend: `PLACEHOLDER` (procedural / code-generated, works today) ·
`NEEDS PRODUCTION ASSET` (should be replaced before a serious marketing push).

**Phase 2 update:** the procedural device/platform geometry was substantially
upgraded (layered chassis/glass/structural-plate/camera-detail/UI-block
screen on the phone; a three-panel cascading interface architecture with a
live data-node cluster on the platform; a new five-piece "ConvergenceCore"
motif reused across the hero and the Services section). All of it is still
code-generated primitives, not modelled art — the briefs below describe
what a real modelling pass would add on top of what code can already do.

---

## ASSET-001 — Intro/Hero 3D Device Assembly

- **File name:** n/a (code-generated)
- **Target path:** `src/components/canvas/SceneObjects.tsx`
- **Purpose:** The "phone" and "platform" objects that assemble during the
  cinematic intro and persist as the hero backdrop.
- **Section:** Homepage intro / hero
- **Type:** 3D MODEL (currently CODE-GENERATED primitives)
- **Format:** Three.js `RoundedBox` / `PlaneGeometry` primitives
- **Target dimensions:** N/A (procedural, responsive to viewport)
- **Target file size:** N/A — zero asset weight by design
- **Transparency:** Yes (glass/screen materials use transparency)
- **Duration if video:** N/A
- **Loop requirement:** Continuous idle motion in the hero state
- **Desktop version:** Full particle count, full camera choreography
- **Mobile version:** Reduced particle count, shorter camera travel
- **Production method:** Procedural geometry — a layered phone (structural
  plate, physical-material chassis with clearcoat, transmissive glass,
  camera detail, edge-accent lines, and a screen built from individually
  emissive "UI block" planes standing in for a status bar/cards/nav row)
  and a three-panel cascading platform (front web surface with a browser
  top bar, mid system plane, rear data plane carrying a small live node
  cluster). This deliberately avoids disguising placeholder geometry as
  finished art — no baked textures, no literal branding.
- **Generation / modelling brief (for a future upgrade):** A low-poly
  stylised phone chassis (roughly 2000–4000 tris) with real bevels and a
  proper display-cutout/camera notch, UV-unwrapped for an actual emissive
  UI texture (see ASSET-002), plus a matching "interface slab" object with
  bevelled panel edges. Export as compressed `.glb` (Draco or meshopt) under
  ~2MB combined. Keep the silhouette proportions used in `phaseTargets.ts`
  and `coreTargets.ts` so the intro choreography and Services state changes
  don't need re-tuning.
- **Status:** PLACEHOLDER — functional, intentionally abstract, meaningfully
  richer after the Phase 2 pass than a flat rectangle.

---

## ASSET-002 — Hero / Intro Screen Content

- **File name:** n/a
- **Target path:** Texture applied to the "screen" mesh in `PhoneAssembly`
- **Purpose:** Represent "the interface is connected to something bigger"
  during the Activation phase, per the master brief.
- **Section:** Homepage intro
- **Type:** TEXTURE / UI SCREENSHOT
- **Format:** WebP or compressed PNG, ideally with alpha
- **Target dimensions:** 512×1024 (portrait, matches phone screen aspect)
- **Target file size:** Under 150KB
- **Transparency:** Optional
- **Production method:** Currently individually emissive plane primitives
  arranged as a status bar, content cards and a nav row (`UIBlocks` in
  `SceneObjects.tsx`) — an abstracted interface, not a texture.
- **Generation brief:** A stylised, non-literal abstraction of a CatchZone
  app screen (e.g. a cropped, blurred composition drawn from real IslamQuest
  screenshots) baked into a single emissive texture — real interface, not a
  fabricated dashboard.
- **Status:** PLACEHOLDER — reads as "an interface" today; a real texture
  would make it read as "CatchZone's interface".

---

## ASSET-003 — Open Graph / Social Share Image

- **File name:** `CatchZone Wording.png` (existing asset, reused)
- **Target path:** `/public/assets/images/CatchZone/CatchZone Wording.png`
- **Purpose:** `og:image` / Twitter card image site-wide.
- **Section:** SEO / social sharing
- **Type:** EXISTING CATCHZONE ASSET (reused as-is)
- **Format:** PNG
- **Target dimensions:** Recommended 1200×630 — the existing file has not
  been confirmed at that exact ratio.
- **Production method:** Reused existing brand asset.
- **Status:** NEEDS PRODUCTION ASSET — confirm/crop to 1200×630 for
  correct social-card rendering across platforms.

---

## ASSET-004 — Case Study / Project Hero Video

- **File name:** n/a
- **Target path:** `public/video/`
- **Purpose:** An optional short demo clip for the IslamQuest case study
  (the current page still shows a "demo coming soon" placeholder on the
  legacy `/apps/islamquest/` page).
- **Section:** `/work/islamquest`
- **Type:** VIDEO
- **Format:** MP4 (H.264) + WebM, muted, loop
- **Target dimensions:** 1920×1080 or portrait 1080×1920 depending on the
  final capture
- **Target file size:** Under 4MB for a 10–15s loop
- **Duration if video:** 10–20 seconds
- **Loop requirement:** Yes, seamless
- **Production method:** Real screen capture from the shipped app.
- **Status:** NEEDS PRODUCTION ASSET — not fabricated; simply not yet
  captured. Omitted from the site until it exists.

---

## ASSET-005 — ConvergenceCore Signature Motif (Services section)

- **File name:** n/a (code-generated)
- **Target path:** `src/components/canvas/ConvergenceCore.tsx`,
  `src/lib/three/coreTargets.ts`
- **Purpose:** The five-piece modular object (phone / web / data / system /
  automation) that reconfigures as the visitor scrolls through Services —
  the site's one original spatial motif, tying the hero's assembled product
  to its deconstructed capabilities.
- **Section:** Homepage `#what-we-build`
- **Type:** 3D MODEL (currently CODE-GENERATED primitives — RoundedBox,
  cylinder stack, icosahedron + torus rings, cone chevrons)
- **Production method:** Procedural, deliberately geometric/abstract rather
  than literal icons, so it reads as one coherent object family.
- **Generation / modelling brief (for a future upgrade):** Five matching
  low-poly pieces (under 500 tris each) sharing one material language
  (the phone/web pieces already established in ASSET-001) so the whole
  cluster reads as fragments of a single manufactured product. This is a
  strong candidate for an eventual CatchZone brand mark if refined further.
- **Status:** PLACEHOLDER — the concept and choreography are real; the
  geometry itself is a first pass.

---

## ASSET-006 — IslamQuest Featured Case Study Screens

- **File name:** existing `1_SS.png`–`8_SS.png` under
  `/public/assets/images/islamquest/`
- **Target path:** `src/components/work/FeaturedProjectCard.tsx`
  (`ScreenStack`)
- **Purpose:** The cascading Z-space screen composition on the homepage and
  `/work` featured card.
- **Section:** Selected Work
- **Type:** EXISTING CATCHZONE ASSET (reused as-is)
- **Production method:** These are already professionally composed
  marketing captures (phone mockup + gradient background + caption), not
  raw device screenshots, which is why they read well stacked directly.
- **Note for future case studies:** products without pre-composed marketing
  shots will need either real device-frame photography/mockups or a
  consistent Figma/Blender device-frame template applied before they'd cascade
  as cleanly as IslamQuest's do here.
- **Status:** EXISTING CATCHZONE ASSET — no action needed for IslamQuest.

---

## ASSET-007 — Lumi / Rawdah Cycle / CSCS Google Play Listing URLs

- **Status:** RESOLVED (V1 launch-polish pass) — the real Google Play URLs
  for Lumi (`com.catchzone.lumi`), Rawdah Cycle (`com.catchzone.rawdahcycle`)
  and IEH: CSCS Test Prep (`com.catchzone.cscs`) were supplied directly in
  `docs/CATCHZONE_LAUNCH_POLISH.md` and are now wired into `projects.ts`
  and rendered as real Google Play store badges (`StoreBadges`) site-wide.
  All four flagship apps now link to their real live listing.

---

## ASSET-008 — Individual screenshots for Lumi, Rawdah Cycle, CSCS

- **Status: RESOLVED for Rawdah Cycle and CSCS (Final V1 visual completion
  pass).** The site owner supplied real marketing/feature-graphic artwork
  for both — `public/assets/images/cscs/CSCSBanner.png` (real "IEH: CSCS
  Test Prep" feature graphic showing the real app UI) and
  `public/assets/images/rawdah-cycle/RawdahCycleBanner.png` (real "Rawdah
  Cycle" feature graphic). Both are wired in as `heroAsset` in
  `projects.ts` and rendered via `BannerShowcase` (the same composite-banner
  treatment already used for Lumi) — not double-framed in an extra phone
  chassis, since the artwork already contains its own device mockups.
- **Lumi:** unchanged — still the existing `LumiBanner.png` via
  `BannerShowcase`, now with a rose-gold/blush device-frame accent ring.
- **Still open:** discrete multi-screenshot `ScreenCascade` galleries (like
  IslamQuest's 8-screen cascade) are not available for any of the three —
  only single composite banners exist. Google Play itself
  (`play.google.com`) remains blocked by this environment's network egress
  policy, so individual listing screenshots still cannot be fetched
  directly. If discrete screenshots are supplied later, add them to the
  `screenshots` array in `projects.ts` and `ScreenCascade` will pick them up
  with no other code changes.

---

## ASSET-009 — Rawdah Cycle feature/capability copy

- **Status: RESOLVED.** The real Rawdah Cycle feature-graphic artwork
  supplied for ASSET-008 shows real on-screen product content (cycle/phase
  tracking, mood and symptom trend charts, wellbeing guidance content). The
  capability bullets in `projects.ts` were written directly from what is
  literally visible in that owner-supplied artwork — no invented metrics or
  claims, same as the CSCS bullets sourced from its own supplied artwork.

---

## ASSET-010 — The Blossom Group / FDE Fire & Security client-work visuals

- **Status: RESOLVED.** The site owner supplied four real screenshots
  directly: `blossom-primary.png` (blossomgroup.co.uk homepage),
  `blossom-secondary.png` (Blossom About page), `fde-primary.png`
  (fde.uk.com homepage), `fde-secondary.png` (FDE services/reviews
  section) — all under `public/assets/images/client-work/`. `ClientWorkCard`
  now renders each as a premium laptop scene: Blossom uses a warm
  champagne/gold chassis (matching its own brand palette) with the primary
  screenshot on the main display and the secondary screenshot as a
  companion panel; FDE uses a dark graphite chassis with a red accent
  hinge/edge trace, same primary/secondary composition. No placeholder or
  "site preview pending" state remains for either.

---

## ASSET-011 — Approved brand files (company + CatchZone Voice)

- **Status: SUPPLIED and in use** (final branding, light mode and Voice
  readiness pass). Four owner-approved files:
  - Company dark `Catchzone logo Dark.png` → `public/brand/catchzone-logo-dark.svg`
  - Company light `Catchzone logo light.png` → `public/brand/catchzone-logo-light.svg`
  - Voice dark `CatchZone Voice Neon Wave Logo-1.png` → `public/brand/voice/catchzone-voice-logo-dark.svg` (+ `.webp`)
  - Voice light `CatchZone Voice Waveform Logo-2.png` → `public/brand/voice/catchzone-voice-logo-light.svg` (+ `.webp`)
- Company logos are full SVG masters traced from the approved artwork
  (`scripts/brand/vectorise_logo.py`); the compact mobile wordmarks
  (`catchzone-wordmark-{dark,light}.svg`) and `catchzone-icon.svg` come from
  the same vectors. Voice lettering is vector; the soft neon waveform is kept
  as a cleaned raster inside the SVG (it cannot be traced without changing it).
- Favicon / app icons, `public/og/catchzone.png`, `public/og/catchzone-voice.png`
  and `public/brand/catchzone-logo-schema.png` were regenerated from the vectors.
- Retired and removed: `catchzone-logo.webp`, `catchzone-wordmark.webp`, the
  light-mode `.logo-plate`, and `voice/catchzone-voice-{cinematic,minimal}-{dark,light}.webp`
  (from the `BrandMatched` files). Historic files under
  `public/assets/images/CatchZone/` are left untouched (legacy `/apps` pages may use them).

## ASSET-014 — CatchZone School HR logos

- **Status: SUPPLIED and in use.** Two owner-approved files:
  - `School HR Dark.png` → `public/brand/school-hr/catchzone-school-hr-logo-dark.svg`
  - `School HR Light.png` → `public/brand/school-hr/catchzone-school-hr-logo-light.svg`
  - Compact icon: `public/brand/school-hr/catchzone-school-hr-icon.svg`
- SVG masters traced from the approved artwork (`scripts/brand/vectorise_logo.py school-hr`);
  see `docs/THEME_AND_BRANDING.md`.
- Not supplied (and not fabricated): real School HR application screenshots.
  The website uses illustrative interface previews with fictional data; if
  approved screenshots become available they can replace or complement them.
- No dedicated social preview image was created for `/school-hr` or
  `/products`; they use the site default `/og/catchzone.png`. Optional future asset.

## ASSET-015 — Team artwork (supplied)

- **Status: SUPPLIED and in use.** Two owner-approved archives: five chrome
  character portraits and five abstract chrome sculptures, each in dark and
  light (20 images) → `public/team/*.webp`. Mapping and processing:
  `docs/TEAM.md`. The original ZIP files are not stored in the repository.
- Limitation: portraits are ~700×880 px, sharp up to ~420 CSS px wide on 2×
  screens. Larger presentations would need higher-resolution source artwork.

## ASSET-016 — Rawdah Cycle screenshots (deferred by owner)

- Some Rawdah case-study images need updating; explicitly deferred to a
  future update. Availability, store badges and links were updated only.

## ASSET-013 — Optional future Voice assets (not required)

- Real product photography or screen recordings of the private two-person
  evaluation app would strengthen `/voice/business`. None were supplied, so
  none were fabricated; the pages use live UI and abstract waveform visuals.

---

## ASSET-017 — Homepage V2 hero: portal scene and posters (claude/catchzone-premium-v2)

- **Files:** `public/home/hero/poster-{dark,light}-{wide,mid,tall}.webp` (six stills, 15–37 KB each);
  scene code in `src/components/home/hero/`.
- **Source / licence:** original CatchZone work. The portal, wall, phone, cards, browser panel and data
  modules are procedural three.js geometry; every screen is drawn at runtime on a canvas in the page's own
  font (Archivo, SIL OFL via Google Fonts). No third-party models, textures, HDRIs or photographs. Lighting is a
  drei Lightformer studio environment plus one spotlight, all in code.
- **Posters:** rendered from the live scene at its first-paint pose with
  `scratchpad qa/posters.cjs`-style Playwright capture (`window.__CZ_HERO_STILL__ = "start"`, copy hidden):
  wide 2400×1000 @1.4x, mid 1240×1000 @1.4x, tall 714×847 @2x, WebP q76. Re-render whenever the scene,
  palette or camera changes (the CSS anchors them at the scene's lens-shift point: 71% / 60% / 50%).
- **Content:** a fictional, unbranded operations app (bookings, approvals, reminders) labelled
  "Illustrative interface" on the page. It names no client, product or real customer.
- **Status:** `PLACEHOLDER` quality ceiling. Procedural geometry is convincing at hero scale but is not a
  modelled, textured device. A production pass could add: a modelled phone (glTF, Draco/Meshopt) with
  real bevel topology and a brushed-titanium anisotropic map, a CC0 plaster normal map for the wall
  (Poly Haven), and baked contact shadows. None of this is needed to ship the direction.

## Notes

- All CatchZone logos, the IslamQuest banner/screenshots, and the Lumi
  banner under `/public/assets/` are real, existing production assets and
  have been reused as-is — see `docs/IMPLEMENTATION_NOTES.md` for the full
  list of what was preserved from the previous site.
- No client logos, testimonials, award badges, or fabricated statistics
  appear anywhere in the new build.
