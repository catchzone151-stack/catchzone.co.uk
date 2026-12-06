# CatchZone design & creative-engineering toolkit

Set up on `claude/catchzone-premium-v2` (December 2026) for the premium redesign. This file records what is
installed, how to use it, what each tool may and may not decide, and what was deliberately left out.

Verify at any time:

```bash
node scripts/design-toolkit/verify.mjs --network
```

## Precedence: the CatchZone briefs win

These skills are opinionated. Where a skill disagrees with CatchZone's own docs (`CLAUDE.md` and the briefs it
lists), **the CatchZone docs win**. In particular:

- **Real content only.** Never invent clients, testimonials, metrics, awards or logos, whatever a skill suggests.
  Taste Skill's house rule 9 (put contacts on `.example`, hide phone numbers and addresses) is for demo builds:
  CatchZone's real contact details stay. Its "licensed stand-in photographs" must never imply real client work.
- **Brand.** The approved logo artwork and the dark-default theme (`docs/THEME_AND_BRANDING.md`) are fixed.
  Palettes and fonts from UI/UX Pro Max or Taste Skill are options to study, not replacements.
- **Product truth.** Voice, School HR and pricing rules (`docs/CATCHZONE_VOICE.md`, `docs/CATCHZONE_SCHOOL_HR.md`,
  `docs/BOOKING_AND_CHLOE.md`) still apply to any new design.
- **Versions.** The site runs three r170, R3F 9, drei 10, GSAP 3.12, Motion 12 and Next 15. The Three.js skills target
  r183–r186: check that an API exists in `node_modules/three` before using it, and do not upgrade three just to
  follow a skill.
- **Accessibility and fallbacks.** Reduced motion, no-WebGL fallbacks and semantic DOM (master brief) win over any
  effect a skill proposes.

## Installed skills (`.claude/skills/`)

Every third-party skill was read in full or scanned (scripts, network calls, hooks and tool grants) at the pinned
commit in `scripts/design-toolkit/skills.lock.json`. Each folder carries its upstream licence as `LICENSE.upstream`.
Only the skills relevant to a Next.js marketing site are installed, which keeps per-turn context small (about 3k
tokens of skill descriptions).

| Area | Skills | Source (licence) |
|---|---|---|
| Art direction / anti-template taste | `design-taste-frontend` | Leonxlnx/taste-skill (MIT), installed by script |
| Design-system intelligence | `ui-ux-pro-max` | nextlevelbuilder/ui-ux-pro-max-skill (MIT) |
| Design engineering & motion craft | `emil-design-eng`, `animate`, `choreograph`, `review-animations`, `animation-performance`, `fix-layout-shift`, `apple-design`, `prototype` | emilkowalski/skills (MIT) |
| GSAP (official) | `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-react`, `gsap-plugins`, `gsap-performance` | greensock/gsap-skills (MIT) |
| Three.js / R3F foundations | `threejs-fundamentals`, `threejs-react-three-fiber`, `threejs-materials`, `threejs-lighting`, `threejs-textures`, `threejs-loaders`, `threejs-shaders`, `threejs-postprocessing`, `threejs-performance`, `threejs-asset-pipeline` | CloudAI-X/threejs-skills (MIT) |
| Realistic lighting & image quality | `threejs-lighting-and-gi`, `threejs-exposure-color-grading`, `threejs-camera-direction`, `threejs-temporal-stability`, `threejs-reference-reading` | scottstts/Threejs-Awesome-Graphics-Agent-Skills (MIT) |
| Browser automation | `playwright-cli` | Microsoft Playwright 1.63.0, bundled skill (Apache-2.0) |

The plugin skill `frontend-design:frontend-design` (Anthropic) is already available in sessions and complements these.

Local changes to upstream files: Playwright's skill had its `allowed-tools` narrowed from all `npx`/`npm` commands to
Playwright CLI commands, plus a usage note. Codex-only `agents/openai.yaml` files and UI/UX Pro Max's test folder
were dropped. Nothing else was edited.

### Taste Skill (installed by script, not committed)

It carries about 40 MB of sample photos, icons and demo scenes, so it is fetched at its reviewed commit instead
of being committed:

```bash
bash scripts/design-toolkit/install-taste-skill.sh
```

The script runs `git fetch` on the exact commit, checks the SHA and the skill name, and copies only `skills/taste-skill`
to the gitignored `.claude/skills/design-taste-frontend/`. The cloud environment's setup script runs it on every fresh
container. Review notes: its scripts (gate, perf, shoot, consistency, icons, photos) drive a local headless Chrome over
CDP and fetch only from localhost, pinned jsDelivr icon packages, Wikimedia Commons and Google Fonts. There are no
POSTs and no remote code. Its `Stop` hook acts only while a Taste build is armed (`.taste-skill/build.json`,
gitignored) and is written never to trap the session. Useful on its own: `node .claude/skills/design-taste-frontend/scripts/perf.mjs <url>`.

## Browser testing, screenshots and visual inspection

Cloud sessions ship Chromium plus Playwright **1.63.0** (`/opt/node-tools`). Do not run `playwright install`, and do
not add Playwright to `package.json` just for tooling. Three interfaces are available, all on that one browser:

1. **Playwright agent CLI**, the token-efficient default for agents (skill: `playwright-cli`):
   ```bash
   playwright cli open http://localhost:3000/
   ```
   Then use `snapshot`, `click e12`, `resize 390 844`, `screenshot --filename=…`, `console` and `close`. Locally,
   `npm i -g @playwright/cli` provides the same commands as `playwright-cli`.
2. **Playwright scripts**: `require('playwright')` works from any folder in the cloud container. Use this for
   repeatable multi-viewport capture. `node scripts/design-toolkit/verify.mjs --url <url> --shot <file>` is a minimal
   example.
3. **Playwright MCP**: built in as `playwright mcp` (24 browser tools). It is not configured in `.mcp.json`, because
   the CLI covers the same ground with far less context. Add it only if a task needs MCP specifically:
   `{"playwright": {"command": "playwright", "args": ["mcp", "--headless"]}}`.

WebGL renders through SwiftShader (CPU), so scenes, shaders and HDRI lighting can be screenshotted and checked, but
frame-rate numbers are not representative of a real GPU. Save screenshots to the session scratchpad, not the repo.

Standard review widths: 1440×900, 1024×768, 768×1024 and 390×844, in both themes and with reduced motion.

## Motion documentation (MCP)

`.mcp.json` registers Motion's free hosted MCP server (`https://mcp.motion.dev`). It needs no key and offers
`search-motion-docs` and `insert-motion-component` for the current `motion` package. Claude Code asks once per
project before enabling it. Results marked "Motion+" are paid and their source is not included; nothing here needs
Motion+.

## 3D assets, HDRIs and textures: Poly Haven (CC0)

```bash
node scripts/design-toolkit/polyhaven.mjs search hdris studio --limit 10
```

The same script also takes `search textures --q metal`, `search models lighting`, `info <id>` and
`get <id> --out <dir> [--res 1k|2k|4k] [--format hdr|exr|jpg]`.

Downloads are MD5-checked, and each asset folder gets a `polyhaven-credits.json` (authors, CC0 licence, source).
Verified end to end: a 1k studio HDRI as image-based lighting plus a glTF model with PBR materials rendered correctly
with the site's three r170 in headless Chromium.

Workflow: download into the scratchpad while exploring. Only promote what a page really ships into `public/`,
optimised (glTF with Draco/Meshopt and KTX2 textures; 1k–2k HDRIs for lighting, preferably prefiltered), and record it
in `docs/ASSET_MANIFEST.md`. The `threejs-asset-pipeline`, `threejs-loaders` and `threejs-lighting-and-gi` skills cover
the rest. Three.js loaders and decoders are already in `node_modules/three/examples/jsm`.

Other free CC0 sources worth knowing (not reachable from the cloud container without allowlisting): ambientCG
(materials), the Khronos glTF Sample Assets (via GitHub), and Kenney (stylised models).

## Components and inspiration

| Source | Access from here | Licence / cost | How to use |
|---|---|---|---|
| Magic UI (magicui.design) | Yes, shadcn-style JSON registry (258 items) | MIT, free | `curl https://magicui.design/r/<name>.json`, read the `files[].content`, adapt it to our Tailwind tokens. Uses `motion`, already a dependency. |
| Aceternity UI (ui.aceternity.com) | Yes, `https://ui.aceternity.com/registry/<name>.json` | Aceternity licence (not MIT): free tier usable in commercial end products for us or clients; source files may not be resold or redistributed as-is; All-Access blocks are paid | Same approach, built into our own components. Never copy paid content. |
| 21st.dev | Site reachable; registry needs a signed-in account; the Magic MCP needs an API key | Community components with per-author licences; Magic MCP has paid tiers | Manual: only if the owner creates an account (see below). |
| Motion (motion.dev) | Via the free MCP server above | Motion is MIT; Motion+ is paid | Docs and free examples only. |
| three.js examples (threejs.org/examples) | Yes; source also on GitHub (`mrdoob/three.js`) and in `node_modules/three/examples` | MIT | Study techniques, then reimplement in R3F. |
| Awwwards | Not allowlisted | Inspiration only | Browse it yourself. Never copy a site's design, copy or assets. |

The project has no shadcn `components.json`, and none is needed: registry components are read as source and adapted
by hand, so no new dependencies arrive unreviewed.

## Not installed, and why

- **Superdesign** (superdesigndev/superdesign-skill, MIT; also in the Anthropic plugin directory). It is a hosted
  service: it needs a browser login to superdesign.dev, uploads codebase context to its cloud, runs an unpinned
  `npx @superdesign/cli@latest` on every call, and its CLI ships PostHog telemetry. Free credits are limited and paid
  plans recur. It was not installed automatically. The free local equivalent is `prototype` (Emil Kowalski), which
  builds several genuinely different variants behind a visual picker, combined with `design-taste-frontend`. To use
  Superdesign anyway, install the "Superdesign" plugin from the Claude plugin directory and sign in yourself.
- **21st.dev Magic MCP**: needs an account and API key (paid tiers beyond the free allowance).
- **Motion+** (MotionScore audits, premium examples): paid. `animation-performance` and Taste's `perf.mjs` cover
  performance auditing for free.
- **parallax-threejs** plugin (Three.js debugging MCPs): community plugin with four MCP servers and a PostToolUse
  hook, which is heavy for the benefit. Playwright, SwiftShader screenshots and the Three.js skills cover visual
  checks.
- **audit-suite** plugin: bundles copies of Emil's and Vercel's skills that are already covered here.
- Emil Kowalski's mobile/native and library-specific skills (`animate-expo`, `write-swift`, `ask-sonner`,
  `mobile-native`, `gestures` and others) and the procedural-world Three.js skills (oceans, planets, vegetation,
  clouds) are out of scope for this site and were left out to save context.

## Network access (cloud environment)

The environment allowlist was extended for this toolkit with `api.polyhaven.com`, `dl.polyhaven.org`,
`cdn.jsdelivr.net`, `mcp.motion.dev`, `magicui.design`, `ui.aceternity.com`, `21st.dev` and `threejs.org`. GitHub, npm
and Google Fonts were already reachable.

Node's built-in `fetch` needs `NODE_USE_ENV_PROXY=1` behind the cloud proxy. `polyhaven.mjs` and `verify.mjs` set it
for themselves.

## Updating a pinned skill

1. Fetch the new upstream commit into a scratch folder and review the diff: `SKILL.md` instructions, scripts,
   `hooks:` and `allowed-tools:` in frontmatter, and every network call.
2. Copy the reviewed folders over the vendored ones (or update `TASTE_SHA` in the installer), keeping
   `LICENSE.upstream`.
3. Update the commit in `scripts/design-toolkit/skills.lock.json`.
4. Run `node scripts/design-toolkit/verify.mjs --network`.
