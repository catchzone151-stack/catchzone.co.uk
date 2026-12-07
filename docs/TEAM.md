# CatchZone — "The people behind CatchZone" team experience

- Data: `src/data/team.ts` (five profiles, alt text, CTAs, disclosure).
- Components: `src/components/team/` — `TeamExperience` (interactive cards +
  profile dialog), `TeamSection` (About page `#team`), `TeamPreview`
  (homepage, sculptures only + "Meet the Team" → `/about#team`), `TeamImage`
  (theme-matched artwork).
- Artwork: `public/team/{slug}-{sculpture|portrait}-{dark|light}.webp`.

## Artwork mapping (verified by inspecting the supplied images)

| Profile | Sculpture (supplied file → dark / light) | Portrait (supplied) |
| --- | --- | --- |
| Daniel Reed — Lead Software Engineer | interlocking orbital rings (`…PM-1` / `…PM-6`) | `Daniel_Reed_Dark/Light.png` |
| Chloe — Operations & Client Coordinator | flowing flame-like ribbons (`…PM-2` / `…PM-7`) | `Chloe_Dark/Light.png` |
| Ahsan Hussain — Founder, Product Lead & Full-Stack Developer | central twisting helix (`…PM-3` / `…PM-8`) | `Ahsan_Hussain_Dark/Light.png` |
| Natasha — Product Designer (formerly “Maya Khan”) | folded, draped forms (`…PM-4` / `…PM-9`) | `Maya_Khan_Dark/Light.png` → `natasha-*.webp` |
| Oliver Bennett — QA & Delivery Lead | interconnected glass cubes (`…PM-5` / `…PM-10`) | `Oliver_Bennett_Dark/Light.png` |

December 2026: "Maya Khan" was renamed **Natasha** (role unchanged: Product Designer). The
approved artwork is unchanged — only the files were renamed to `natasha-*.webp`, and the old
`/team/maya-khan-*.webp` URLs redirect permanently. Profiles open as dialogs on About, so no
page URL changed.

Processing (no regeneration): sculptures 1254² transparent PNG → 720² WebP
(alpha kept); portraits ~702×880 → centre-cropped to 690×864 WebP (removes a
3–4 px white strip on the left edge of the dark Natasha artwork; all crops
identical), never upscaled. Portraits are shown at most ~420 CSS px wide, so
they stay sharp on 2× screens; larger presentation would need higher-resolution
source artwork.

## Interaction

Card select → lift, light sweep, others fade (≈220 ms) → shared-layout
expansion into the profile dialog (Motion `layoutId`, 500 ms) → sculpture
crossfades into the character with a light sweep (550 ms) → staggered profile
text. Previous / Next (and ← →), Close / "All profiles" / Escape; focus moves
into the dialog, is trapped there and returns to the originating card. Prev /
Next crossfade in place; closing on the opening profile morphs back to its card.
Theme images swap via `.theme-only-*` (instant, no flicker). Reduced motion:
layout morphs and sweeps are skipped; content simply fades.

## Content rules

No invented histories, degrees, employers, locations, social profiles,
headcounts or `Person` structured data. Daniel Reed, Natasha and Oliver
Bennett are disclosed on the page as CatchZone's digital specialist identities;
artwork is labelled as stylised, not photographic.

Chloe remains part of the team. The website's guided assistant is now **CatchZone Connect**
— an original technological core, not a person — so the 128 px assistant avatar crops that
were cut from Chloe's portrait were removed (her approved portrait files are unchanged).
See `docs/BOOKING_AND_CONNECT.md`.

Tests: `npm run test:team`; `node scripts/team/qa-browser.mjs`.
