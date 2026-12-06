# CatchZone Claude Project Instructions

This repository is undergoing a major redesign and commercial repositioning.

## Authoritative build brief
Before making redesign changes, read `docs/CATCHZONE_MASTER_BUILD.md` completely and treat it as the authoritative creative, commercial, UX, motion, accessibility, performance and implementation specification.

When the final showcase asset pack and CatchZone logo are supplied with a Claude Code task, also read `docs/CATCHZONE_SHOWCASE_DROP.md` completely before implementing or changing the showcase/portfolio work.

For the current Work/showcase, branding, Product Lab and IslamQuest visual refinement pass, also read `docs/CATCHZONE_REFINEMENT_BRIEF.md` completely.

For the latest surgical composition corrections, also read `docs/CATCHZONE_FINAL_TWEAKS.md` completely. It is the newest authority for the specific homepage IslamQuest placement and `/work` opening/layout fixes. Where it conflicts with an older refinement note, `docs/CATCHZONE_FINAL_TWEAKS.md` wins.

For the production launch dependency/security pass, read `docs/CATCHZONE_LAUNCH_SECURITY.md` completely. During that pass, it is the latest authority for dependency versions, migration scope and validation. The site design is already approved; do not use the security upgrade as an excuse to redesign it.

For CatchZone Voice work (`/voice*`, the homepage Voice spotlight, the public demo), read `docs/CATCHZONE_VOICE.md` and `docs/VOICE_DEMO_OPERATIONS.md`. Never enable paid Soniox processing or expose `SONIOX_DEMO_API_KEY` client-side; the demo must stay fail-closed until its documented prerequisites are met.

For CatchZone School HR (`/school-hr`), the Products navigation and `/products`, read `docs/CATCHZONE_SCHOOL_HR.md`. Market both products confidently but factually: the website preview uses sample browser-side data only; never connect it to the School HR application, never present planned modules as live, and never invent deployments, customers or integrations.

For `/careers`, read `docs/CAREERS.md` (role profiles only — no salaries, no live-vacancy claims, no JobPosting schema). For SEO conventions and the latest audit, read `docs/SEO_REPORT.md` and use `pageMetadata()` from `src/lib/seo.ts` for every page.

For the "people behind CatchZone" team experience (About `#team`, homepage preview), read `docs/TEAM.md` — use only the supplied artwork; no invented personal details or Person schema.

For logos, the light/dark theme system or the pull-string switch, read `docs/THEME_AND_BRANDING.md`. Dark mode is the default and must remain visually identical to the live site; never alter the approved logo artwork.

For pricing (`/pricing`, `src/data/pricing.ts`), Chloe (the guided website assistant) and Cal.com booking, read `docs/BOOKING_AND_CHLOE.md`. Prices always read "From"; Chloe is deterministic (no AI API); booking buttons stay hidden until real Cal.com event links are configured.

For design, motion, 3D/WebGL, asset sourcing and browser QA tooling (project skills in `.claude/skills/`, the Motion docs MCP, Poly Haven assets, Playwright), read `docs/DESIGN_TOOLKIT.md`. Skills are advisory: where one conflicts with these CatchZone docs, the CatchZone docs win. If `.claude/skills/design-taste-frontend/` is missing, run `bash scripts/design-toolkit/install-taste-skill.sh`.

## Working rules
- Inspect the existing repository and assets before changing architecture.
- Preserve real CatchZone content/assets where useful; do not invent testimonials, client logos, awards, metrics, users, revenue, downloads or other unverifiable claims.
- Do not stop at a scaffold, concept, hero or partial build. Continue through implementation, responsive QA, accessibility, performance, error fixing and production build unless genuinely blocked by missing external credentials/assets.
- Keep the design cinematic, dimensional and premium without turning it into a generic cyberpunk/AI/SaaS agency template.
- Maintain semantic DOM content for important copy, navigation, forms and SEO; use WebGL only where it materially improves the experience.
- Treat mobile/tablet as art-directed experiences, not merely scaled desktop layouts.
- Respect reduced motion and provide safe no-WebGL fallbacks.
- Create/update `docs/ASSET_MANIFEST.md` for missing production assets rather than fabricating them.
- Verify builds and visually inspect desktop, tablet and mobile states before declaring completion.

## Start sequence
1. Read `docs/CATCHZONE_MASTER_BUILD.md`.
2. If the showcase asset drop is supplied, read `docs/CATCHZONE_SHOWCASE_DROP.md`.
3. Read `docs/CATCHZONE_REFINEMENT_BRIEF.md`.
4. Read `docs/CATCHZONE_FINAL_TWEAKS.md` and treat it as the latest authority for the final composition pass.
5. If the task is the production dependency/security upgrade, read `docs/CATCHZONE_LAUNCH_SECURITY.md` and treat it as the latest authority for that pass.
6. Inspect the repository thoroughly.
7. Produce a concise implementation plan.
8. Continue immediately into the build unless a genuinely destructive decision requires clarification.
