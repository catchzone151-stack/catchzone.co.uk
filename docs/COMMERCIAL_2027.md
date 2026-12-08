# CatchZone 2027 — commercial transformation report

Branch `claude/catchzone-commercial-2027` · prepared 7 December 2026 · final polish 8 December 2026 (§21) · **not merged, not published**.

This is the handover record for the final 2027 commercial update before the six-month
freeze. It explains what changed, why, how it was verified and what the owner still
needs to decide or configure before publication. It contains no credentials and no
customer-specific pricing arrangements.

---

## 1. Starting branch and commit

| | |
| --- | --- |
| Repository | `catchzone151-stack/catchzone.co.uk` |
| Baseline | `aeb8fe36f0616435327a9d9f72ad4254c59985a2` — “Published your App” (the live site) |
| Working branch | `claude/catchzone-commercial-2027`, created from the baseline |
| Not used | `main`, the release branch, production, and the rejected experimental branches (`claude/catchzone-premium-v2`, `claude/catchzone-cinematic-autoplay` and other cinematic/homepage experiments). Nothing was merged, cherry-picked or copied from them. |

## 2. Final implementation commit

The work was committed in seven stages on the branch:

| Stage | Commit | Scope |
| --- | --- | --- |
| 2 | `8eb3a38` | Central 2027 catalogue, School HR licence maths, enquiry options |
| 3 | `8ecc21d` | Homepage commercial order, AI and maintenance service pages, tabbed pricing |
| 4 | `99b6b4d` | School HR per-employee licences, calculator hand-off, procurement, printable overviews; Voice commercial routes |
| 5 | `c4af920` | CatchZone Connect replaces the Chloe assistant |
| 6 | `3366abd` | Natasha, Services menu, tablet header, illustrative-showcase labels |
| 7 | `0876482` | Verification fixes, accessibility, sitemap dates, this report |

**Final implementation commit: `0876482fe942b6eefb64491ea37e4c65f585fbb2`** (Stage 7). The only later commit records this SHA in
this file. The branch head (`git log -1`) is what should be previewed and reviewed.

The final polish pass (8 December 2026, §21) added five more commits:

| Commit | Scope |
| --- | --- |
| `d827a6c` | Homepage focus, VAT status, credible AI wording, CSCS status, orbital favicon |
| `421fe8f` | Exclusive accordions, exclusive navigation menus, pricing tab scroll |
| `77668ad` | CatchZone Connect refinement and the enquiry-context fix |
| `c90515f` | Targeted dependency fixes, `engines`, Connect body limit |
| final | Verification fixes (QA scripts, print colour scheme), sitemap dates, documentation |

## 3. Summary of completed commercial changes

- **Service hierarchy led by AI and automation.** The order everywhere (navigation, homepage, services, pricing, footer, Connect) is:
  1. AI & Business Automation
  2. Websites & Digital Experiences
  3. Specialist Products
  4. Maintenance & Support
  5. Business Platforms & Applications

  One data source, `src/data/navigation.ts` → `servicesMenu`, drives the desktop Services menu, the mobile menu and the footer.
- **Five new service pages**, sharing one layout (`CommercialServicePage`) and one content file (`src/data/servicePages.ts`):
  - `/services/ai-automation`
  - `/services/ai-assistants`
  - `/services/ai-receptionists`
  - `/services/digital-concierge`
  - `/services/maintenance`

  Each page has an outcome-led hero, the problem, the solution, use cases, prices with inclusions, enhancements, onboarding, safeguards, usage and limits, FAQs and a clear next step.
- **One price catalogue.** `src/data/pricing.ts` is the single source for every public figure. The pricing page, service pages, homepage, Connect, enquiry forms, metadata and JSON-LD all read from it, and a test fails if any surface shows a figure that isn't in the catalogue.
- **Pricing page** (`/pricing`) rebuilt as tabs by category. It covers fixed-price entry points (£150 reviews, £350 improvement package), "Better Together" combinations, care plans, payment stages, project terms and FAQs.
- **CatchZone School HR** moved to per-employee licences:
  - an accessible calculator on `/school-hr`, with a hand-off into the enquiry form and Connect
  - a procurement section
  - a printable overview at `/school-hr/overview`
- **CatchZone Voice**:
  - a commercial business page at `/voice/business` (live demonstration, paid pilot, tailored quotation)
  - a printable overview at `/voice/overview`
  - the public demo stays fail-closed
- **CatchZone Connect**, a deterministic digital concierge, replaces the generative "Chloe" assistant. Chloe remains a team member.
- **Homepage order:**
  1. Cinematic journey (unchanged)
  2. AI & Business Automation
  3. Our Specialist Products
  4. Websites, Software & Managed Support
  5. Selected Work
  6. Ecosystem
  7. Process
  8. Team
  9. Call to action
- **Navigation:**
  - The new Services menu reuses the Products menu's disclosure pattern (link plus chevron, hover, Escape, outside click).
  - The 768 px header overlap is fixed.
  - The mobile menu gains a Services expander.
- **Start a Project** accepts deep links (`?service=`, combinations, School HR `plan` and `staff`) and keeps the original five engineering ids and combination links working.
- **Team:** "Maya Khan" renamed to **Natasha**, Product Designer, with the same artwork renamed. The old image URLs redirect with a 308.
- **Portfolio honesty:**
  - Every illustrative showcase now says plainly that it's a fictional organisation using sample data.
  - App availability wording was corrected (see §11).

## 4. Existing design preservation

- **Not modified:**
  - the scroll-controlled cinematic homepage (`CinematicJourney`), which is not autoplay
  - the Three.js / React Three Fiber scenes
  - the light/dark theme system and the pull-string switch
  - the approved logo artwork
  - typography, colour tokens and motion language
- **Dark mode** remains the default and is visually unchanged apart from the new content sections.
- **New sections and pages** reuse existing primitives (`Reveal`, `shell`, `font-display`, surface/line/accent tokens, the `product-contrast` panel style), so they read as part of the same site rather than a new template.
- **Header geometry** at 1024 px and wider is unchanged apart from the Services chevron. At 768 px the logo and padding were tightened so the navigation no longer touches the call to action (about 24 px clear on each side).
- **Connect launcher:** a small chrome-bezel "core" in the corner. It has no auto-open, sound, badge counts or pop-ups.

## 5. New service pages and route inventory

New indexable routes (all use `pageMetadata()`, a self-referencing canonical and Service + BreadcrumbList + FAQPage JSON-LD):

| Route | Purpose |
| --- | --- |
| `/services/ai-automation` | AI & Business Automation overview: review, automation, assistants, receptionists, concierge |
| `/services/ai-assistants` | AI Website Assistant |
| `/services/ai-receptionists` | AI Receptionist |
| `/services/digital-concierge` | Custom Digital Concierge |
| `/services/maintenance` | Care plans and support |

New supporting routes:

| Route | Notes |
| --- | --- |
| `/school-hr/overview` | Printable School HR overview (`noindex, follow`) |
| `/voice/overview` | Printable Voice overview (`noindex, follow`) |
| `/api/connect/enquiry` | Connect enquiry endpoint (`/api/chloe/enquiry` kept as an alias for cached pages) |

The sitemap has **33 URLs**. Every pre-existing route is preserved, with no URL removed or renamed.

## 6. Final approved public pricing

Every figure below is read from `src/data/pricing.ts` and `src/lib/schoolHrPricing.ts`. "From" prices are starting prices for a clearly defined scope, not quotations.

**AI & Business Automation**

| Service | Price | Basis |
| --- | --- | --- |
| Business Automation Review | £150 | Fixed price, paid in full before work begins |
| Business Automation | From £500 | Starting price |
| AI Website Assistant | From £395 | Implementation, then managed service from £79 / month |
| AI Receptionist | From £595 | Implementation, then managed service from £99 / month |
| Custom Digital Concierge | From £750 | Starting price |
| Advanced AI Integrations | Tailored quotation | Scoped individually |

**Websites & Digital Experiences**

| Service | Price | Basis |
| --- | --- | --- |
| Website Health Check | £150 | Fixed price |
| Website Improvement Package | £350 | Fixed price |
| Essential Business Website | From £750 | Starting price |
| Professional Bespoke Website | From £3,500 | Starting price |

**Specialist Products**

| Product | Price | Basis |
| --- | --- | --- |
| CatchZone School HR | From £1.75 | Per employee / month, billed annually, minimum £600 a year (see §7) |
| CatchZone Voice | Tailored quotation | Live demonstration → paid pilot → quotation |

**Maintenance & Support** (billed monthly in advance)

| Plan | Price |
| --- | --- |
| Essential Care | £49 / month |
| Business Care | £99 / month |
| Systems Care | From £249 / month |

**Business Platforms & Applications**

| Service | Price |
| --- | --- |
| Custom Web Application | From £4,000 |
| Android & iOS App | From £4,000 |
| Business Platform & Dashboard | From £6,200 |
| Complete Digital Ecosystem | From £18,000 |

**Better Together combinations:**
- Bespoke Website + Web Application, from £7,200
- Bespoke Website + Android & iOS App, from £7,200
- Bespoke Website + Business Platform, from £9,300
- Web Application + Android & iOS App, from £7,600
- Web Application + Business Platform, from £9,700
- Android & iOS App + Business Platform, from £9,700

**Additional work:** £75 per hour.

**Payment stages:**
- Fixed-price items are paid upfront.
- Essential websites and starter automations: 50% to begin, 50% on completion.
- Larger projects: 50% / 30% / 20%.
- Care plans and managed AI: monthly in advance.
- School HR: annually in advance.
- Tailored work: as agreed in the proposal.

No online card payments. Every engagement starts with a written proposal and an invoice.

**Not stated anywhere:**
- VAT treatment (owner decision, §17)
- delivery times, discounts, countdowns or "cheapest" claims
- unlimited usage

Hosting, domains, third-party subscriptions, developer accounts, and AI or telephony usage are stated as separate charges.

## 7. School HR calculation rules

Defined once in `src/lib/schoolHrPricing.ts` and used by:
- the `/school-hr` calculator
- `/pricing`
- Connect
- the School HR enquiry email
- the printable overview

| Licence | Per employee / month | Minimum a year |
| --- | --- | --- |
| Essentials | £1.75 | £600 |
| Standard | £2.15 | £750 |

- **Annual licence** = the greater of the minimum and employees × rate × 12. The arithmetic is in whole pence, so it's exact.
- **First year** = annual licence + basic onboarding (from £350, invoiced separately).
- **Billing:** annually in advance.
- **Headcount validation:**
  - rejected: empty, zero, negative, decimal, non-numeric, and more than 5,000 staff (more than 5,000 gets a tailored-proposal message)
  - accepted: "1,200"
  - above 250 staff a multi-school note appears
- **Trusts, special schools and multi-school arrangements** get the approved tailored wording. No discounted or customer-specific pricing is encoded anywhere.

Examples, generated from the real module:

| Staff | Essentials annual | Essentials first year | Standard annual | Standard first year |
| --- | --- | --- | --- | --- |
| 20 | £600 (minimum) | £950 | £750 (minimum) | £1,100 |
| 29 | £609 | £959 | £750 (minimum) | £1,100 |
| 30 | £630 | £980 | £774 | £1,124 |
| 50 | £1,050 | £1,400 | £1,290 | £1,640 |
| 80 | £1,680 | £2,030 | £2,064 | £2,414 |
| 85 | £1,785 | £2,135 | £2,193 | £2,543 |
| 100 | £2,100 | £2,450 | £2,580 | £2,930 |
| 250 | £5,250 | £5,600 | £6,450 | £6,800 |

The minimum stops applying at 29 staff on Essentials and 30 on Standard.

The website preview of School HR still uses **sample browser-side data only**. It isn't connected to the School HR application, and planned modules are not presented as live (`docs/CATCHZONE_SCHOOL_HR.md`).

## 8. CatchZone Connect architecture

Connect is a deterministic, rules-based digital concierge. It is also a working example of the Custom Digital Concierge service it sells.

```
visitor text ─► text.ts      normalise (case, accents, punctuation, common misspellings)
             ─► interpret.ts recognise industries, problems, features, named offers,
                             budgets, headcounts, negations ("not an app")
             ─► engine.ts    ordered decision rules → a Reply
             ─► answers.ts   fixed steps (menu, prices, payments, ownership, timescales …)
                journeys.ts  guided journeys (e.g. restaurant → missed calls → AI Receptionist)
             ─► Reply { say[], cards[], actions[], lead? }
             ─► ConnectPanel renders text, recommendation cards and buttons
                ConnectLeadForm → review → confirm → POST /api/connect/enquiry
```

| File | Role |
| --- | --- |
| `src/lib/connect/text.ts` | Normalisation and phrase matching |
| `src/lib/connect/interpret.ts` | Intent and entity recognition, including named offers ("essential website", "AI receptionist") |
| `src/lib/connect/engine.ts` | Decision rules; recommends the simplest suitable service first, never an expensive package by default |
| `src/lib/connect/answers.ts` | Fixed answers (`STEPS`) |
| `src/lib/connect/journeys.ts` | Guided journeys |
| `src/lib/connect/routes.ts` | Allowlist of pages and anchors Connect may open. Typed URLs and unknown pages never navigate. |
| `src/lib/connect/leads.ts` | Lead topics, budget bands and payload building |
| `src/components/connect/*` | Launcher, panel, lead form, the animated core and an `OpenConnectButton` used on pages |

Behaviour:
- Opens only when the visitor chooses to.
- Escape minimises and returns focus.
- Navigating to a recommended page minimises the panel and keeps the conversation (in memory only).
- Closing asks before clearing the conversation.
- On phones, Connect is a bottom sheet. In landscape it is a full-height panel.
- Prices shown in Connect come only from the catalogue.
- The School HR calculator works inside the panel.

## 9. Confirmation: zero generative AI API calls by Connect

- **No AI SDK installed:** no OpenAI, Anthropic, Gemini or other generative AI SDK is in `package.json`.
- **No AI hosts in the CSP:** `connect-src` allows only `'self'`, Soniox (Voice demo only, which is disabled) and Cal.com.
- **One external call:** the Connect enquiry route makes exactly one call, to Resend, to deliver the enquiry email.
- **Enforced by a test:** `scripts/connect/test-connect.mjs` ("zero generative AI") fails if any Connect file imports an AI SDK, names an AI provider host or a `*_API_KEY`, or calls `fetch` for anything other than `/api/connect/enquiry`, and if `package.json` gains an AI SDK. A sibling test forbids browser storage, `innerHTML`/`eval` and personal details in URLs.
- **No personal data stored or shared:** Connect keeps no conversation history beyond the open tab (React state). It writes no cookies, `localStorage`, `sessionStorage` or IndexedDB, and puts no personal details in URLs or analytics events.

## 10. Booking and enquiry behaviour

**Booking (Cal.com):**
- Four optional events: introduction call, project consultation, School HR demo, Voice demo.
- Set with `NEXT_PUBLIC_CAL_*` public booking links (`src/data/booking.ts`).
- **None are configured**, so every "Book a Call" button is hidden and visitors are offered the enquiry forms instead.
- Configuring a link shows its buttons automatically. No code change is needed.

**Enquiries:** five routes share one hardened pipeline (`docs/SECURITY_NOTES.md`):
- Start a Project
- School HR
- Voice
- Careers
- Connect

| Situation | What the visitor sees |
| --- | --- |
| Sent (Resend accepts) | Confirmation, e.g. "Brief sent. Thanks, — we'll be in touch at …" |
| `RESEND_API_KEY` not set | HTTP 503. A friendly message and an "email us instead" option. Nothing is lost from the form. |
| Resend rejects / network error | HTTP 502. "Sorry, your brief couldn't be sent just now", the form intact, and a "Send via email" fallback. |
| Rate limited (more than 5 in 10 minutes per IP) | HTTP 429 with a retry message |

- **Recipient and reply:** every email goes to the fixed inbox `info@catchzone.co.uk`, with Reply-To set to the enquirer.
- **Email fallbacks** open the visitor's own email client locally. Nothing passes through a server or a log, and Connect's fallback carries only the topic in the subject line.
- **Connect leads:** the visitor reviews their details and explicitly confirms before anything is sent.

## 11. App store changes

| App | Status shown | Change |
| --- | --- | --- |
| IslamQuest | Live on Google Play and the App Store | Already correct (UK App Store link). Verified. |
| Rawdah Cycle | **Free** · Live on Google Play and the App Store | "Completely free" added. App Store link changed from `/us/` to the UK `/gb/` listing. |
| Lumi | Live on Google Play · iOS coming soon | Dated promise "iOS planned for December 2026" removed |
| IEH: CSCS Test Prep | Live on Google Play · iOS coming soon | Dated promise removed. **See the owner flag below.** |

- Official store badges (`StoreBadges`) were already in the repository and are used unchanged.
- **Reachability** (checked 7 Dec 2026):
  - The IslamQuest, Lumi and Rawdah Google Play listings and both App Store listings respond normally.
  - The **CSCS Google Play listing (`com.catchzone.cscs`) returns Google Play's "Not found" page**. This is a genuine invalid or unpublished listing, not a network limitation, and the CatchZone developer page lists only IslamQuest, Lumi and Rawdah. The baseline site had the same link. It was left in place for the owner to decide (§17).

## 12. SEO baseline and final comparison

Baseline: the live site (30 indexable pages). Final: this branch, production build.

| Check | Result |
| --- | --- |
| `robots.txt` | Unchanged |
| Titles | Unchanged on all 30 existing pages |
| Canonicals, `og:url`, robots meta, Google verification | Unchanged on all 30 existing pages |
| JSON-LD types | Unchanged on existing pages. Specialist product offers now use per-employee `UnitPriceSpecification` for School HR. |
| Meta descriptions | Updated on 6 pages to match the new offer: `/`, `/services`, `/services/web`, `/pricing`, `/school-hr`, `/work/rawdah-cycle` |
| H1s | Updated on 4 pages (see below) |
| New pages | 5 service pages, each with a unique title and description, a self-canonical, and Service + BreadcrumbList + FAQPage JSON-LD |
| Noindex | `/school-hr/overview`, `/voice/overview` (printable duplicates), `noindex, follow` |
| Sitemap | 33 URLs; `lastmod` updated only where content changed |
| `scripts/seo/audit.mjs` | **43 pages audited, 0 problems, no orphan pages** |

The four H1 changes:
- `/pricing`: "Clear prices, from a £150 check to a complete ecosystem"
- `/school-hr`: "Less paperwork. More time for your school."
- `/services/web`: "Websites & Digital Experiences"
- `/voice/business`: "Your advisers. Any supported language. One conversation."

`docs/SEO_REPORT.md` has the conventions and history.

## 13. Security review

- **Secrets:**
  - None committed. The scan of the repository for API-key, private-key and AWS-key patterns found nothing.
  - No server secret appears in client bundles. `.next/static` was checked for `RESEND_API_KEY` and `SONIOX_DEMO_API_KEY`.
  - The only `NEXT_PUBLIC_*` values are the four public Cal.com links.
- **Enquiry routes:**
  - Checks: JSON only, same-origin guard (a cross-origin POST returns 403), honeypot, field whitelists and length limits, CR/LF stripping, HTML-escaped email bodies.
  - Delivery: fixed recipient, Idempotency-Key, 10 s provider timeout, generic error reasons.
  - Rate limit: 5 per 10 minutes per IP.
  - Tests confirm the Resend key is never logged or returned.
- **Connect:**
  - Navigation allowlist (`Object.hasOwn`, so `constructor` and other prototype keys can't be used as routes).
  - No `innerHTML`, no browser storage, no personal data in URLs.
  - Confirmation is required before sending.
- **Voice demo stays fail-closed.** `/api/voice/status` returns `{"available":false,"reason":"disabled"}` and `/api/voice/session` returns 503. No paid Soniox processing was enabled or used during testing (`docs/VOICE_DEMO_OPERATIONS.md`).
- **Headers:** unchanged (`nosniff`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`). The Content-Security-Policy is still **report-only** (see `docs/SECURITY_NOTES.md` for enforcing it).
- **No payment or checkout:** nothing new collects card details, passwords or school employee records.
- **Dependencies:**
  - No upgrades (the brief forbids unrelated upgrades). The lockfile changed only its `resolved` registry URLs.
  - `npm audit` reports 1 critical, in `cross-spawn` 7.0.6. It's a Windows-only command-injection advisory that arrives through `@react-three/drei` → `cross-env` and through `eslint`. Neither spawns processes at runtime on the server or in the browser.
  - It also reports 11 moderate, all in development and lint tooling (`minimatch`, `glob`, `rimraf` via eslint / typescript-eslint).
  - Recommended as a separate, tested maintenance task after the freeze, not bundled into this release.

## 14. Accessibility review

- **axe-core (WCAG 2.0/2.1 A + AA):**
  - Scope: 18 key routes × 2 themes × 2 widths (1440, 390), plus the open Connect panel and the open Services menu.
  - Result: **78 scans, 0 violations**.
  - One issue type was found and fixed during the pass: horizontally scrollable tables on phones weren't keyboard-reachable. They are now focusable, named regions.
- **Navigation:**
  - Services and Products follow the disclosure pattern: link plus `aria-expanded` button, Escape returns focus, closes on blur, outside click and route change.
  - Hover never replaces the button.
  - The mobile menu is a labelled modal dialog with expandable sections.
- **Connect:**
  - The launcher is a named button.
  - Opening moves focus into the panel. Each new reply receives focus without jumping the scroll.
  - Escape minimises and returns focus.
  - Every action is a real button or link.
  - Errors use `role="alert"`.
  - The launcher is reachable by keyboard.
- **Calculator:**
  - Labelled number input and slider.
  - Validation messages are in text, not colour alone.
  - Results are announced to screen readers once the figure settles. Slider movement doesn't produce a stream of announcements.
- **Motion:**
  - `prefers-reduced-motion` is respected throughout (the sweep ran in reduced motion).
  - No new autoplay.
  - Pages work without WebGL.
- **Content:** illustrative showcases and team artwork are disclosed in text. Neither has Person schema.

## 15. Actual test results

Run on the final branch with a production build (`npm run build`, Node 22):

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass: no warnings or errors |
| `npm run build` | Pass: 49 static pages generated |
| Voice API (mocked) | 39 / 39 |
| School HR enquiry | 18 / 18 |
| Careers | 14 / 14 |
| Team and content | 7 / 7 |
| Start a Project | 14 / 14 |
| Pricing, School HR licence maths, routes and booking | 16 / 16 |
| CatchZone Connect | 51 / 51 |
| **Total `npm test`** | **159 / 159 passed** |
| SEO audit | 43 pages, 0 problems, no orphans |
| axe-core | 78 scans, 0 violations |
| Responsive sweep | 37 routes × 7 viewports × 2 themes = **518 page loads, 0 problems** (no horizontal overflow, no page or console errors) |
| Connect browser QA | Pass |
| Start a Project browser QA | Pass |
| Team browser QA (`scripts/team/qa-browser.mjs`) | 0 findings on a clean run. See §18. |

All enquiry tests mock Resend. **No real email was sent and no paid service was used.**

The Connect browser QA covered:
- hover tooltip and focus on open
- the restaurant journey
- the lead form: review, confirm, mocked success
- the 503 error path
- keyboard access
- navigation that keeps the conversation
- the School HR calculator inside the panel
- Escape and close-confirm
- the mobile sheet and the landscape panel
- no storage keys written and no personal data in URLs

The Start a Project browser QA covered:
- deep-link preselection: AI Receptionist; School HR + Standard; Bespoke Website + Mobile App
- mocked success ("Brief sent.")
- mocked 502 (friendly error with an email fallback)

Viewports used by the responsive sweep: 360×740, 390×844, 768×1024, 1024×768, 1280×800, 1440×900 and 844×390.

## 16. Visual verification

The production build was inspected in screenshots in both themes at:
- desktop: 1280 and 1440
- tablet: 768 and 1024
- mobile: 360 and 390, plus 844×390 landscape

Areas covered:
- homepage opening (cinematic, unchanged), AI section, specialist products, websites and support, selected work
- pricing and the care-plan tab
- all five new service pages
- School HR calculator and overview
- Voice business and overview
- About/team (Natasha)
- the Work page's live apps
- Start a Project (before, success and error)
- the header at 768, 900, 1024, 1280 and 1440
- the Services and Products menus
- the mobile menu
- Connect: launcher, open panel, recommendation card, lead review, sent, error, mobile sheet, landscape, tablet
- the Connect core at 4× in both themes

Issues found and fixed during review:
- the 768 px header overlap
- the 360 px overflow of the School HR overview licence table
- right-alignment of wrapped prices in service-page price cards
- Connect panel header wrapping, layering under the site header, and short-landscape height
- Connect reply scroll position and duplicated calls to action

## 17. Remaining external configuration requirements and owner decisions

**Configuration** (set in the hosting environment, never in Git):

| Setting | Purpose | Without it |
| --- | --- | --- |
| `RESEND_API_KEY` | Production email delivery for all five forms | Forms return 503 and offer the email fallback |
| `RESEND_FROM_EMAIL` (optional) | Overrides the sender (must be on a domain verified in Resend) | Each form uses its built-in sender on `brief@catchzone.co.uk` (see §21.8) |
| `NEXT_PUBLIC_CAL_INTRO_CALL`, `NEXT_PUBLIC_CAL_PROJECT_CONSULTATION`, `NEXT_PUBLIC_CAL_SCHOOL_HR_DEMO`, `NEXT_PUBLIC_CAL_VOICE_DEMO` | Cal.com public booking links | Booking buttons stay hidden |
| `FORM_ALLOWED_ORIGINS` (optional) | Extra allowed origins for the form guard | Same-origin only |
| Voice demo variables (`VOICE_DEMO_*`, `SONIOX_DEMO_*`) | Public Voice demo | Leave unset. The demo stays disabled until every prerequisite in `docs/VOICE_DEMO_OPERATIONS.md` is met. |

**Owner decisions and verification** (nothing below was invented or provisioned):

1. ~~**VAT treatment.**~~ **Resolved 8 Dec 2026:** the owner confirmed CatchZone Ltd is not VAT-registered. One central statement appears where quotations are discussed (§21.3). Revisit it if CatchZone registers for VAT.
2. **AI provider usage allowances.** Managed AI Website Assistant and AI Receptionist plans say they include "an agreed conversation/call allowance — not unlimited". The actual allowance numbers are not published and need owner confirmation before contracts.
3. **Provider selection** for commissioned AI assistants, receptionists and telephony. Pages say providers are assessed per client. No provider is named or contracted.
4. **Calendar configuration.** Supply the four Cal.com event links, or confirm that booking stays enquiry-only.
5. **Production email.** Add the Resend key and a verified sending domain, then send one real test enquiry from each form after publication.
6. **Voice enterprise capabilities.** The copy is deliberately hedged ("assessed per client", "may involve", "agreed during the technical assessment"). Confirm before any of it is strengthened:
   - telephony and contact-centre integration
   - processing region and data residency
   - retention terms
   - configured business terminology
   - latency
   - two-person guided demonstrations

   None are claimed as delivered for a client.
7. ~~**CSCS Google Play listing.**~~ **Resolved 8 Dec 2026:** the listing still returns "Not found", so CSCS is shown as in development with no store badge (§21.4). Restore the badge in `src/data/appStores.ts` once the listing is live again.
8. **"iOS coming soon" for Lumi and CSCS.** Confirm that this is still the direction. No date is promised.
9. **Ownership wording** was made more precise on 8 Dec 2026 (§21.4): ownership of bespoke deliverables, and of third-party, licensed and CatchZone-owned items, is defined in the written quotation and contract. Confirm that it matches your contract terms.
10. **Printable overviews** (`/school-hr/overview`, `/voice/overview`) are browser "Print or save as PDF" pages. No static PDF is published. Confirm this is acceptable for procurement.
11. **`/api/chloe/enquiry` alias** can be removed after the publication has been live for a few weeks (it exists only for cached pages).
12. **Dependency advisories** (§21.9): 5 moderate, development-only advisories remain in the ESLint 8 chain. Schedule the Next/ESLint upgrade as a separate maintenance task.
13. **Node runtime** (§21.9): approve the one-line `.replit` change from `nodejs-20` to `nodejs-22`.

## 18. Known limitations

- **Connect vocabulary.** Connect understands the phrases in its vocabulary (industries, problems, features, named services, budgets, headcounts, common misspellings). Anything outside it gets a clarifying question and the menu, not a guess. That is by design.
- **Conversation lifetime.** The conversation lives in the open tab only. A full page reload or a new tab starts fresh. That is intentional: no storage.
- **Rate limits** are in memory per server instance. On an autoscaling host each instance counts separately.
- **The CSP is report-only.**
- **Booking and email** are inactive until configured (§17).
- **Team browser QA timing.** The team QA script (`scripts/team/qa-browser.mjs`) includes timing-sensitive video and animation checks that can occasionally flag on a slow machine. A clean rerun passes with 0 findings.
- **Node runtime.** The Replit runtime is still declared as Node 20 (end-of-life). All verification ran on Node 22. `package.json` now declares `engines.node >= 20.9.0`. See §21.9 and `docs/SECURITY_NOTES.md` for the prepared production change; it was not made here because it alters production.
- **Online booking.** Cal.com stays unconfigured by design (§21.7).
- **Payment.** There is no online payment, by design.

## 19. Owner preview instructions

Preview the branch locally on Windows in the **existing** folder
`C:\Users\Admin\Desktop\CatchZone-Commercial-2027`. It doesn't need Replit, makes no new
clone and deletes nothing of yours.

1. Open **Windows PowerShell** and paste the block below. It:
   - checks that the folder is the preview clone on `claude/catchzone-commercial-2027` (otherwise it stops without changing anything)
   - checks the free disk space
   - fast-forwards the branch, never discarding local changes
   - runs `npm ci` only if `package-lock.json` changed or `node_modules` is missing
   - rebuilds only if the commit changed
2. Open <http://localhost:3006> when "Ready" appears. Press `Ctrl+C` to stop.

The final polish pass changed `package-lock.json`, so the first run after it performs one `npm ci`.

```powershell
& {
  $branch = "claude/catchzone-commercial-2027"
  $dir    = "C:\Users\Admin\Desktop\CatchZone-Commercial-2027"
  if (-not (Test-Path (Join-Path $dir ".git"))) { Write-Host "$dir is not the existing preview clone. Nothing was changed." -ForegroundColor Red; return }
  Set-Location $dir
  $current = git rev-parse --abbrev-ref HEAD
  if ($current -ne $branch) { Write-Host "This folder is on '$current', not $branch. Nothing was changed." -ForegroundColor Red; return }
  $free = (Get-PSDrive -Name $dir.Substring(0,1)).Free / 1GB
  Write-Host ("Free space on drive {0}: {1:N1} GB" -f $dir.Substring(0,1), $free)
  if ($free -lt 2) { Write-Host "Less than 2 GB free. Free some space first; nothing was changed." -ForegroundColor Red; return }
  git pull --ff-only origin $branch
  if ($LASTEXITCODE -ne 0) { Write-Host "Fast-forward failed (local changes or a diverged branch). Nothing was overwritten." -ForegroundColor Red; return }
  Write-Host ("Now at: " + (git log -1 --format="%h %s"))
  $lockHash   = (Get-FileHash package-lock.json).Hash
  $lockMarker = "node_modules\.cz-lock-hash"
  if (-not (Test-Path "node_modules") -or -not (Test-Path $lockMarker) -or (Get-Content $lockMarker) -ne $lockHash) {
    Write-Host "Dependencies changed or missing - running npm ci (replaces node_modules in place)." -ForegroundColor Yellow
    npm ci
    if ($LASTEXITCODE -ne 0) { Write-Host "npm ci failed - see the message above." -ForegroundColor Red; return }
    Set-Content $lockMarker $lockHash
  } else { Write-Host "Dependencies unchanged - skipping npm ci." }
  $head        = git rev-parse HEAD
  $buildMarker = ".next\cz-built-commit"
  if (-not (Test-Path $buildMarker) -or (Get-Content $buildMarker) -ne $head) {
    npm run build
    if ($LASTEXITCODE -ne 0) { Write-Host "Build failed - see the message above." -ForegroundColor Red; return }
    Set-Content $buildMarker $head
  } else { Write-Host "Build already matches this commit - skipping npm run build." }
  Write-Host "Preview starting at http://localhost:3006  (Ctrl+C to stop)" -ForegroundColor Green
  npx next start -p 3006
}
```

Using the preview:
- **Forms:** without `RESEND_API_KEY` they show the "couldn't be sent" state with an email fallback. That is expected.
- **Booking:** buttons stay hidden.
- **Voice demo:** stays disabled.
- **Theme:** use the pull-string switch at the top right to check light mode.

## 20. Production publication checklist

Publication needs the owner's **separate, explicit approval**. Nothing has been merged or published.

1. ☐ Review the preview (§19) on desktop, tablet and phone, in both themes.
2. ☐ Decide on the open owner items in §17: allowances, providers, iOS wording, ownership wording, Voice claims, the Node runtime change. VAT and the CSCS listing were settled on 8 Dec 2026.
3. ☐ Set `RESEND_API_KEY` (and optionally `RESEND_FROM_EMAIL`) in the production environment, then run the email smoke test in §21.8 after publication.
4. ☐ Add the Cal.com links, or leave booking hidden deliberately.
5. ☐ Leave all Voice demo variables unset unless `docs/VOICE_DEMO_OPERATIONS.md` has been completed.
6. ☐ Merge `claude/catchzone-commercial-2027` into the release branch through a reviewed pull request. Do not cherry-pick parts of it.
7. ☐ On the release environment, run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. All must pass.
8. ☐ Publish, then smoke-test on the live domain:
   - the homepage scroll journey
   - `/pricing` tabs
   - `/school-hr` calculator
   - the Connect launcher
   - one real enquiry from each form (check the inbox and Reply-To)
   - `/sitemap.xml`
   - `/robots.txt`
   - a 404 page
9. ☐ Submit the updated sitemap in Google Search Console, and request indexing for the five new service pages.
10. ☐ Watch the browser console for CSP `[Report Only]` messages for a few weeks before enforcing the CSP.
11. ☐ After a few weeks live, remove the `/api/chloe/enquiry` alias, and schedule the dependency maintenance task.

## 21. Final polish pass (8 December 2026)

A refinement pass on the same branch. The approved design, prices and dark theme are
unchanged, except where the brief asked for a change: the homepage, Connect, the favicon and
wording. Nothing was merged, deployed or published.

### 21.1 Interaction fixes

- **Exclusive accordions.** `src/components/ui/AccordionGroup.tsx` groups related native
  `<details>` elements with `<details name>`, plus a script fallback. Opening one closes the
  others in the same group. Clicking the open item closes it. When an item above collapses,
  the heading the visitor just pressed stays exactly where it was.
  - Applied to service FAQs and pricing details, every `/pricing` category and its FAQ, the
    Voice and School HR FAQs, the School HR packages, the offer strip and the web pricing.
  - Careers role profiles open one at a time.
  - Forms, checkboxes and calculators are untouched.
- **Navigation menus.** The desktop Services and Products menus close each other. In the
  mobile menu, opening Services closes Products and vice versa.
- **Pricing tabs.** Choosing a category scrolls to its start just below the fixed header
  and the sticky tab bar. Both heights are measured live, so this holds at every
  breakpoint. The scroll is smooth unless the visitor prefers reduced motion.
  - Deep links (`#care-plans`, `#essential-care`), Connect navigation, back/forward, the
    no-JS fallback and the ARIA tab pattern are kept.
  - Malformed hashes are ignored safely (`src/lib/pricingHash.ts`).

### 21.2 Homepage

- The large consumer-app showcase was removed from the homepage only. The component, its
  data, `/work` and the project pages are unchanged. Section 07 has a discreet "View our work" link.
- Numbering: 01–04 cinematic journey (unchanged), then:
  - 05 AI & Business Automation ("Help more customers. Automate the busywork.")
  - 06 Specialist Products
  - 07 Websites, Software & Support
  - 08 Flagship Service
  - 09 Process & Trust

  There are no gaps.

### 21.3 VAT, prices and copy

- The owner confirmed CatchZone Ltd is not VAT-registered. One central statement,
  `VAT_STATEMENT` in `src/data/pricing.ts`, reads "CatchZone Ltd is not currently
  VAT-registered. No VAT is charged." It appears on:
  - `/pricing`
  - the School HR calculator
  - the Start a Project budget step
  - the Connect review step
  - both printable overviews

  It is not repeated on every price.
- **No price was changed, and nothing was added for VAT.** All prices still come from
  `src/data/pricing.ts`, and the tests enforce this.
- AI wording no longer makes absolute claims. It now describes:
  - approved information and safeguards
  - human hand-over
  - "AI can make mistakes"
  - public-model training as a requirement of provider selection and processing arrangements
  - no unconditional "24/7" or "every call answered"

  The footer description now covers AI automation, websites and business systems.

### 21.4 CSCS, ownership and favicon

- **CSCS.** The Google Play listing still returns "Not found", checked against working
  CatchZone listings. CSCS is shown as in development with no store badge or link. The
  `/work/cscs` page and its artwork are kept.
- **Ownership.** The wording now defers to the written quotation and contract. It
  distinguishes bespoke deliverables from third-party services, licensed components,
  CatchZone-owned products and hosting.
- **Favicon.** A new orbital emblem replaces the "Z", derived from the logo's orbit and node:
  - a green/cyan ring with a bright node and a violet accent
  - formats: SVG, ICO (16/32/48), 16 and 32 px PNG, and a full-bleed Apple touch icon
  - no conflicting references
  - the approved logo artwork itself is untouched

### 21.5 CatchZone Connect

The panel was substantially refined. It is still a deterministic, rules-based engine with
**no generative-AI API, no paid chatbot, no AI subscription and no external AI processing**,
and no browser storage.

- **Look and layout.** A graphite glass console with restrained cyan and green accents.
  - The core has independently rotating rings (SVG/CSS; still for reduced motion).
  - Compact (400 px) and expanded modes: a large console on desktop and a full-height sheet
    on phones.
  - Four views: Discover, Compare & Calculate, Arrange and Conversation.
- **Content.**
  - Welcome: "Welcome to CatchZone Connect. What would you like to achieve for your
    business?"
  - Ten grouped, icon-led starting points.
  - Rich recommendation cards: price, why it fits, inclusions, expandable details,
    compare, learn more, relevant work, quote.
- **Restaurant journey.** "What would you like customers to do on your website?" offers:
  menus and opening hours, reserve tables, order online, find and contact, or bespoke.
  - The recommendation is the Essential Business Website (from £750), with a booking link
    or embed. Advanced booking and ordering are quoted separately.
  - Follow-ups: compare with bespoke (from £3,500), relevant work, automation, and an AI
    receptionist when missed calls were mentioned.
- **Scrolling.** The panel never forces a scroll while the visitor is reading earlier
  messages; a "Jump to latest" button appears instead. The latest reply is never hidden
  under the composer.
- **Enquiry context bug (8I), fixed.** Acting on a recommendation used to open the form as
  "General enquiry". It now carries the service, business type, features, challenges,
  budget, staff number, School HR plan and any approved combined build. The visitor can
  change the service. The email shows every field (`docs/BOOKING_AND_CONNECT.md`).
- **Staged form.** Requirements → contact → review. Only name and email are required. The
  review step shows exactly what will be sent. Success appears only after the backend
  confirms delivery; otherwise the visitor gets an honest fallback.
- Choosing a page from Connect minimises the panel and keeps the conversation.
- **Acceptance conversations** are covered by `npm run test:connect`: restaurant, driving
  instructor with missed calls, AI assistant, maintenance recommendations, School HR,
  Voice, combined builds and a general enquiry.

### 21.6 Security

- **CSP.** Still report-only (`next.config.mjs`). There were no violations across 16 routes.
  Enforcing it remains a post-publication step.
- **Connect enquiry route.** The same JSON-only same-origin guard and honeypot as the other
  forms, plus:
  - whitelisted ids for every context field
  - length limits, CR/LF stripping and HTML escaping
  - a new **32 KB body limit (413)**
  - **Idempotency-Key** per submission, so a double click or retry cannot send twice (tested)
  - 5 requests per 10 minutes per IP per server instance
  - 503 or 502, never a false success

  No personal enquiry details go into URLs, analytics or browser storage, and nothing new
  is persisted.
- No new paid services (Redis or otherwise) and no new secrets.

### 21.7 Booking (Cal.com)

Left **unconfigured**, as instructed. No account was created and no availability is shown or
implied. All booking buttons stay hidden until the four `NEXT_PUBLIC_CAL_*` links are
supplied (`docs/BOOKING_AND_CONNECT.md` §3). The alternatives work today:
- the Connect call-back and consultation request
- `/start-a-project`
- the School HR and Voice demonstration forms
- email to info@catchzone.co.uk

### 21.8 Email delivery and production smoke test

Verified in code and mocked tests. **No real email was sent.**

| | |
| --- | --- |
| Required variable | `RESEND_API_KEY`. Without it every form returns 503 `unconfigured` and tells the visitor plainly that online sending isn't available, with an email fallback. |
| Optional variables | `RESEND_FROM_EMAIL` (overrides the sender; must be on a Resend-verified domain), `FORM_ALLOWED_ORIGINS` (extra allowed origins) |
| Recipient | Fixed to `info@catchzone.co.uk` for every form |
| Default senders | All on `brief@catchzone.co.uk`:<br>• Connect: "CatchZone Website"<br>• Start a Project: "CatchZone Project Brief"<br>• School HR: "CatchZone School HR"<br>• Voice: "CatchZone Voice"<br>• Careers: "CatchZone Careers" |
| Reply-To | The visitor's email |
| Duplicates | `Idempotency-Key: <form>/<submissionId>` |
| Failure | 502 `send_failed`. The key and provider details are never logged or returned. |

**Production smoke test, after publication** (owner, about 10 minutes):

1. Confirm `RESEND_API_KEY` is set in the production environment. Confirm `brief@catchzone.co.uk` (or the `RESEND_FROM_EMAIL` address) is on a verified domain in Resend.
2. Send one enquiry each from:
   - Connect (accept a recommendation, then "Request a quote")
   - `/start-a-project`
   - `/school-hr` (the enquiry form)
   - `/voice/business`
   - `/careers`

   Use your own address as the visitor.
3. For each, confirm that:
   - it arrives at info@catchzone.co.uk
   - the sender name is right
   - Reply-To is the visitor's address
   - the subject names the service
   - the Connect email shows the selected service (not "General enquiry") and the context rows
4. Press Send twice quickly on one form. Only one email should arrive.
5. Check the Resend dashboard shows the messages as delivered.

### 21.9 Dependencies and Node runtime

- **`npm audit`.**
  - Before: 12 findings (1 critical `cross-spawn`; 11 moderate in `minimatch`, the
    `@typescript-eslint` packages and the ESLint 8 chain).
  - `npm audit fix` was run **without `--force`**. It changed the lockfile only, within the
    existing ranges.
  - After: **5 moderate, all development-only** (`eslint` 8 → `file-entry-cache` →
    `flat-cache` → `rimraf` → `glob`). The fix needs ESLint 10, which `eslint-config-next`
    15 does not support, so this is an accepted risk until the planned framework upgrade.
  - `npm audit --omit=dev`: **0 vulnerabilities**.
  - No warnings were suppressed.
  - Per-advisory table: `docs/SECURITY_NOTES.md`.
- **Node.**
  - `package.json` now declares `engines.node >= 20.9.0` (required by `sharp` 0.35).
  - `.replit` still says `nodejs-20`, which reached end-of-life in April 2026. The
    one-line change to `nodejs-22` is prepared and documented but **not applied**, because
    it changes the production runtime.
  - All verification ran on Node 22.

### 21.10 CatchZone Voice demo status

Investigated, not changed.
- **Live site.** `/api/voice/status` reports the demo as available (60-second trial).
- **Local preview.** The demo shows as unavailable. This is the deliberate fail-closed
  safeguard in `src/lib/voice/server/config.ts`:
  - the preview has none of the `VOICE_DEMO_*` / `SONIOX_DEMO_*` variables
  - a production build refuses the in-memory store
- It is not a fault. No Soniox usage was consumed in testing: every Voice test mocks the
  provider. No customer-specific or prospect information appears on the site.

### 21.11 SEO

Compared with the end-of-previous-pass snapshot:
- Titles, descriptions, canonicals, `og:url`, robots meta, `robots.txt` and JSON-LD types:
  unchanged.
- H1s changed on 2 pages (copy brief):
  - `/services/ai-automation`: "Help more customers. Automate the busywork."
  - `/services/ai-receptionists`: "Stop missed calls becoming missed work."
- Sitemap: 33 URLs. `lastmod` moved to 8 Dec 2026 only on the pages whose content changed:
  - `/`
  - the three AI service pages
  - `/pricing`
  - `/work`
  - `/work/cscs`
- `scripts/seo/audit.mjs`: 43 pages, 0 problems, no orphan pages.
- The printable overviews stay `noindex, follow`.

### 21.12 Printable overviews

`/school-hr/overview` and `/voice/overview` were checked in print emulation as A4 PDFs, three
pages each:
- the site header, Connect and other screen-only elements are hidden
- the School HR prices come from the central catalogue, and the worked examples match the calculator
- the VAT statement is present on both
- no page errors

**Fix:** in dark mode, printing with "background graphics" on painted the page margins dark.
Print now forces a light colour scheme. This is print-only; the screen theme is unchanged.

### 21.13 Test results (final pass)

| Check | Result |
| --- | --- |
| `npm ci` | Pass on the updated lockfile |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass: no warnings or errors |
| `npm test` | **170 / 170 passed**:<br>• Voice 39<br>• School HR 18<br>• Careers 14<br>• Team/content 8<br>• Start a Project 14<br>• Pricing 19<br>• Connect 58 |
| `npm run build` | Pass |
| `npm audit` / `--omit=dev` | 5 moderate (dev-only) / 0 |
| SEO audit | 43 pages, 0 problems, no orphans |
| Interaction QA (`scripts/qa/qa-interactions.mjs`) | 36 / 36: accordions, menus, pricing scroll, deep links, reduced motion |
| Connect browser QA (`scripts/connect/qa-browser.mjs`) | 49 / 49 |
| Voice browser QA | 0 findings |
| School HR browser QA (including axe) | 0 findings |
| Team browser QA | 0 findings |
| Site QA (`scripts/site/qa-site.mjs`) | 120 checks, 0 findings: responsive sweep, careers, form guards |

QA scripts were updated where the approved 2027 structure had made them stale:
- the 2027 service order and the 05 flagship
- Specialist Products on the homepage
- one open careers profile at a time
- a duplicated block in the Voice QA script

No test was skipped or weakened to pass.

### 21.14 Visual review

Production build, screenshots checked at 1440/1280 desktop and 390 mobile, dark and light:

1. Homepage 05 AI section: new headline, four service cards, no layout shift.
2. Homepage 06 Specialist Products on mobile (Voice card).
3. Homepage 06 Specialist Products in light theme (both product cards).
4. The homepage has no consumer-app showcase; 07 links to `/work`.
5. `/pricing` category chosen on desktop: the heading lands just below the sticky tabs.
6. `/pricing` category chosen on mobile: same, with the measured offset.
7. The `/pricing` VAT statement is discreet, in Payment terms.
8. Exclusive accordion on a service page: only one detail is open, and the heading stays in place.
9. Desktop Services menu; the Products menu closes it.
10. Mobile menu: Services and Products exclusive.
11. Favicons at 16, 32, SVG and Apple touch, on a mid-grey background.
12. `/work/cscs`: "In development", no store badge.
13. `/services/ai-automation` hero and price panel.
14. `/services/ai-receptionists` hero on mobile. "Arrange a consultation" goes to the enquiry form, not a calendar.
15. `/work`: unchanged.
16. Connect compact Discover view (desktop dark), the restaurant recommendation card, the form requirements step and the review step.
17. Connect expanded console: Discover, and Compare & Calculate with the School HR calculator.
18. Connect on mobile, dark and light: Discover, cards and the expanded sheet. "Jump to latest" when scrolled up.
19. Printable School HR and Voice overviews as A4 PDFs: white pages, VAT line present, no screen chrome.

No visual regressions were found in the approved design. The only defect found, the dark
print margins, was fixed (§21.12).
