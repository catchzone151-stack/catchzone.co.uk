# Pricing, CatchZone Connect and Cal.com booking

Pricing and booking were added on 19 Nov 2026. CatchZone Connect replaced the earlier
"Chloe" website assistant in the 2027 commercial update (December 2026). Chloe remains a
member of the team on About; she is no longer the website assistant.

For the full 2027 commercial positioning, see `docs/COMMERCIAL_2027.md`.

## 1. Pricing — single source of truth

`src/data/pricing.ts` holds every service in the 2027 catalogue (categories, offers,
"From" prices, payment terms, care plans, the approved "Better Together" combinations and
the pricing FAQ). School HR licence maths lives in `src/lib/schoolHrPricing.ts`. Together
they feed `/pricing`, the service pages, School HR, CatchZone Connect's answers and cards,
the Start a Project deep links and the enquiry emails — a price changes in one place only.

Rules (owner-approved): fixed prices are labelled as fixed; everything else reads "From";
never a final quotation; no delivery times, discounts, guarantees or VAT statements (VAT is
an open owner decision — see `docs/COMMERCIAL_2027.md`). Voice is tailored and has no public
price. `npm run test:pricing` fails if an unapproved figure or banned wording appears, and
`npm run test:connect` fails if Connect shows any £ figure that the catalogue, the approved
combinations or the School HR maths cannot produce.

### Connected enquiries

| Link | Start a Project result |
| --- | --- |
| `/start-a-project?service=premium-website` | step 1 preselected |
| `/start-a-project?service=premium-website,mobile-app` | both highlighted + "Combined build" note; the brief sends `combination` |

Step-1 ids: `premium-website`, `web-application`, `mobile-app`, `business-system`,
`complete-ecosystem`, `not-sure`. The retired `web-platform` id is still accepted by the API
(`legacyBuildTypeOptions`) so a cached old page can't fail. A combination is only kept if it
is an approved pair that includes the build type; the email subject and step-1 row then
show it. The parameter is read after hydration, so the page remains statically rendered.

## 2. CatchZone Connect — the digital concierge

**What it is.** A deterministic, rules-based guide: "CatchZone Connect — Your digital
concierge". It recognises what a visitor types or chooses, recommends services from the
catalogue with their published starting prices, compares options, estimates School HR
licences, navigates to allowlisted pages and collects a confirmed enquiry.
**It never calls OpenAI, Anthropic, Gemini or any other generative-AI service**, keeps no
browser storage or cookies, and sends nothing until the visitor confirms an enquiry.

### Files (kept separate on purpose)

| Concern | File |
| --- | --- |
| Text normalisation, scoped spelling tolerance | `src/lib/connect/text.ts` |
| Input interpretation (industries, problems, features, named services, questions, budgets, headcount, languages, negations, navigation) | `src/lib/connect/interpret.ts` |
| Conversation state and reply shapes | `src/lib/connect/types.ts` |
| Recommendation rules (input + state + page → reply + state) | `src/lib/connect/engine.ts` |
| Approved answers, comparisons, journeys (`STEPS`) | `src/lib/connect/answers.ts` |
| Journeys other buttons can open | `src/lib/connect/journeys.ts` |
| Allowlisted navigation | `src/lib/connect/routes.ts` |
| Enquiry vocabulary and limits | `src/lib/connect/leads.ts` |
| Prices | `src/data/pricing.ts`, `src/lib/schoolHrPricing.ts` |
| Booking | `src/data/booking.ts` |
| Launcher (core), panel, enquiry form, "Open Connect" buttons | `src/components/connect/*` |
| Enquiry route and email | `src/app/api/connect/enquiry/route.ts`, `src/lib/email/connectEnquiryEmail.ts` |

`/api/chloe/enquiry` re-exports the same handler so pages cached before the change still
deliver (emails are labelled CatchZone Connect).

### Behaviour

- **Launcher**: a 56 px original technological core (SVG/CSS, no external assets),
  bottom-right, safe-area aware, hidden on `/start-a-project`. Slow motion at rest (paused
  while the page scrolls and for reduced motion); hover/focus brightens it and shows the
  tooltip "Explore with Connect". No auto-open, sounds, badges, fake "online" status or fake
  "thinking". The panel code is downloaded only on first hover/focus/open.
- **Panel** (refined 8 Dec 2026): a graphite glass console with restrained cyan and green
  accents; the core has independently rotating rings (SVG/CSS only, still for reduced
  motion). Title "CatchZone Connect", subtitle "Your digital concierge"; expand/restore,
  restart, minimise and close (close asks for confirmation once a conversation exists).
  Compact is 400 px wide; **expanded** is a deliberate large console on desktop
  (`min(1040px, …)` × `min(820px, …)`) and a full-height sheet on phones. Escape minimises;
  focus returns to the launcher. On phones it is a bottom sheet that rises above the
  on-screen keyboard (visualViewport); on short landscape screens it uses the full height.
- **Four views** (an accessible tab set): **Discover** (welcome "Welcome to CatchZone
  Connect. What would you like to achieve for your business?" plus ten grouped, icon-led
  options and page-aware suggestions), **Compare & Calculate** (side-by-side comparisons and
  the School HR licence calculator), **Arrange** (what Connect has noted, plus the next-step
  tiles: quote, call back, consultation, email) and **Conversation**.
- **Recommendation cards**: icon, catalogue price ("From"), why it fits, four inclusions,
  an expandable details section (more inclusions, note, optional extras, payment terms),
  then Request a quote, Compare, Learn more and relevant work where it exists.
- **Scrolling**: a new reply is brought into view only while the visitor is following the
  conversation. If they have scrolled up to read, nothing is forced; a "Jump to latest"
  button appears instead.
- **Recognition**: several requirements per message ("I run a takeaway and keep missing
  calls"), spelling variants of key terms only (ordinary words are never "corrected"),
  accents ("café"), budgets ("£1k", "under a thousand", "around two grand", monthly budgets),
  staff numbers that are never mistaken for budgets, negations ("I don't need an app"),
  existing websites/software, supported Voice languages, and services named by their
  catalogue name ("a quote for the Essential Business Website"). Uncertain input gets one
  clarifying question — never an invented service.
- **Recommendations** start with the simplest suitable option and show the catalogue
  price, what's included, payment terms and optional enhancements. Comparisons: Essential vs
  bespoke website, AI assistant vs concierge, AI Receptionist vs Voice, web app vs mobile app,
  care plans, School HR licences. Approved combined-build prices are used when a visitor
  needs two builds.
- **Mandatory restaurant journey** (§13G of the brief) is implemented word for word and
  covered by tests.
- **Page awareness**: openings differ on School HR, Voice, Pricing, Work, AI, care, web and
  software pages. Navigation minimises the panel and keeps the conversation; same-page
  anchors scroll into view. Only allowlisted routes/anchors can be opened — never a typed URL.
- **School HR**: the shared licence calculator runs inside the panel; its "Request this
  quotation" button opens the Connect enquiry form with the plan and staff number.
- **Booking**: if a Cal.com event is configured, Connect shows that booking button; if not,
  it says plainly that online booking isn't open yet and offers a call request, the
  consultation page or email. It never claims a time has been booked.
- **Enquiries** (three stages since 8 Dec 2026):
  1. **Requirements**: the service, pre-selected from the recommendation the visitor acted
     on and changeable (grouped list, including approved combined builds); type of business;
     "What you mentioned" chips (features and challenges, each removable); School HR
     licence and staff number; message; budget band; timescale.
  2. **Contact**: name and email (the only required fields), organisation, preferred
     contact (phone required only if chosen) and phone.
  3. **Review**: every value exactly as it will be sent, "Prices are starting points…" and
     the VAT statement, then Send. Any edit starts a new submission id.

  A message is required only for a general enquiry. Only these fields are sent — not the
  conversation. Success is shown only after the server confirms Resend accepted the email,
  and it names the service. Otherwise an error offers "Try again", email and the Start a
  Project form; when email isn't configured it says so plainly.
- **Enquiry context fix (8I)**: acting on a recommendation (for example "Request a quote"
  on the Essential Business Website) now carries that service, business type, features,
  challenges, budget, staff number, plan and any combined build into the form. It no longer
  falls back to "General enquiry".

### Enquiry email

To `info@catchzone.co.uk` through the shared Resend path (`inboxDelivery.ts`), subject
`New CatchZone Enquiry — <service> — CatchZone Connect`, Reply-To the visitor. Rows: name,
business or organisation, email, phone, preferred contact, selected service (or approved
combination), services recommended in the conversation (whitelisted, max four), type of
business, licence, features wanted and challenges mentioned (whitelisted ids, max eight
each), staff number and published list-price estimate (School HR), timescale, budget band,
message (or "Not provided (see the selected service and details above)"), source
"CatchZone Connect (website concierge)", page and UK timestamp. No acknowledgement email is
sent to visitors.

Security: JSON-only same-origin guard, honeypot `cz_hp`, whitelisted topic / combination /
recommended / preference / timescale / budget, length limits, phone and page patterns,
CR/LF stripping, HTML escaping, a 32 KB body limit (413), Idempotency-Key per submission
(a double click or retry cannot send twice), 5 requests / 10 min / IP per server instance,
503 when email isn't configured and 502 when Resend fails (never a false success). Uses the
existing `RESEND_API_KEY` (and optional `RESEND_FROM_EMAIL`). No new secrets.

### Changing Connect

- **Prices**: change `src/data/pricing.ts` only; Connect reads it.
- **Answers and journeys**: `STEPS` in `src/lib/connect/answers.ts`. Every step must be
  reachable and every action must resolve — `npm run test:connect` checks both.
- **Vocabulary**: phrase lists in `src/lib/connect/interpret.ts`; spelling variants in
  `src/lib/connect/text.ts` (add a word to `PROTECTED` if it must never be corrected).
- **Pages Connect may open**: `ROUTES` in `src/lib/connect/routes.ts` (tests confirm each page
  and anchor exists).

## 3. Cal.com booking (popup on click)

Booking buttons are **hidden until their event link is configured**, so no dead buttons
are ever published. Configuration is four public booking paths (not secrets), set as
environment variables in Replit and baked in at build time:

| Variable | Event type to create in Cal.com | Used by |
| --- | --- | --- |
| `NEXT_PUBLIC_CAL_INTRO_CALL` | CatchZone Introductory Call — 15 min | header (≥1280 px), mobile menu, footer, homepage final CTA, Services, Pricing hero |
| `NEXT_PUBLIC_CAL_PROJECT_CONSULTATION` | CatchZone Project Consultation — 30 min | Start a Project, Pricing closing CTA, CatchZone Connect |
| `NEXT_PUBLIC_CAL_VOICE_DEMO` | CatchZone Voice Demonstration — 20 min | `/voice*` contact panel, CatchZone Connect |
| `NEXT_PUBLIC_CAL_SCHOOL_HR_DEMO` | CatchZone School HR Demonstration — 20 min | `/school-hr` contact panel, CatchZone Connect |

Value format: `username/event-slug` (or the full `https://cal.com/username/event-slug`).
Anything else is ignored. After setting or changing them: **rebuild and redeploy**.

How it works: `src/data/booking.ts` (config), `src/lib/booking/calEmbed.ts` (loader),
`src/components/booking/BookCallLink.tsx` (button). Cal.com's `embed.js` loads only when a
visitor clicks a booking button; the popup follows the site's light/dark theme (also when
toggled while open) with the CatchZone teal as brand colour. Every button is a real link to
the public Cal.com page, so it still works without JavaScript, with ctrl/cmd-click, or if
the embed is blocked (it then opens that page in a new tab). The report-only CSP allows
`app.cal.com` (script/connect/frame) and `cal.com` (frame).

### Owner setup checklist

1. Create/sign in to the CatchZone Cal.com account **with the CatchZone business Google
   account** — not a personal one.
2. Settings → Calendars: connect that Google Calendar. Enable conflict checking on the
   calendars that should block time; set the **destination calendar** to the CatchZone
   business calendar. Visitors only ever see free/busy slots, never event details.
3. Availability: working hours (the site states Mon–Fri 09:00–18:00), time zone
   **Europe/London** (visitors see their own time zone).
4. Create the four event types above with: video location (e.g. Google Meet), buffer
   before/after (suggest 10 min), minimum notice (suggest 24 h), daily booking limit,
   booking questions (name, email, optional notes), confirmation emails, reminders
   (Workflows, where your plan allows), and rescheduling/cancellation links enabled.
5. Copy each event's path (e.g. `catchzone/intro-call`) into the four Replit variables,
   rebuild and redeploy.
6. Verify on the live site, in both themes and on a phone: slots appear; book a test slot;
   the Google Calendar entry lands in the business calendar; attendee confirmation and host
   notification arrive; reschedule and cancel from the email links; a busy calendar slot is
   not offered.

### Not verified in development

The build sandbox cannot reach cal.com, and no CatchZone event types exist yet, so the live
popup, slots, bookings, calendar entries, emails, rescheduling and cancellation are
**untested** until the checklist above is completed. Verified locally: gating (no buttons
when unconfigured, and Connect's honest fallback), correct event per button with placeholder
paths, theme hand-off code, lazy loading (no Cal.com request on page load) and the
blocked-embed fallback.

## 4. Analytics

The site has no analytics implementation, so no conversion tracking was added (no new
trackers or subscriptions). A booking click is never reported as a booking. If analytics is
added later, the natural hooks are: `BookCallLink` click, Connect/Start a Project success
states, and Cal.com's `bookingSuccessful` embed event for confirmed bookings. Never put
enquiry details in analytics events or URLs.

## 5. Tests

- `npm run test:connect` — enquiry route with Resend mocked (fields, escaping, whitelists,
  School HR estimate, validation, honeypot, guards, 503/502, idempotency, rate limit, the
  Chloe alias); the brief's restaurant script and acceptance conversations; spelling, budget,
  headcount, negation and named-service recognition; central prices only; conversation graph;
  allowlisted routes and anchors; booking honesty; no generative-AI calls, browser storage or
  personal data in URLs; enquiry context (8I), the 413 body limit and an end-to-end mocked
  delivery from recommendation to email.
- `node scripts/connect/qa-browser.mjs <base-url> [screenshot-dir]` — the panel in a real
  browser: views, expand/restore, restaurant journey, staged form, review, mocked success and
  errors, "Jump to latest", navigation minimising the panel, mobile sheet, both themes.
- `npm run test:pricing` — catalogue, combinations, School HR maths, copy rules.
- `npm run test:forms` — Start a Project step-1 ids, the legacy id and combinations.
