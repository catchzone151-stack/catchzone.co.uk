#!/usr/bin/env node
/**
 * Tests for CatchZone Connect:
 *  - the enquiry route (/api/connect/enquiry, and its /api/chloe/enquiry alias)
 *    with Resend mocked — NO email is ever sent;
 *  - the rules engine: the brief's acceptance conversations, the mandatory
 *    restaurant script, spelling tolerance, budgets, headcounts, negations,
 *    follow-ups and page awareness;
 *  - central pricing, allowlisted routes and anchors, booking honesty;
 *  - security scans: no generative AI calls, no browser storage.
 * Run with: npm run test:connect
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
const jiti = require("jiti")(import.meta.url, { alias: { "@": path.join(root, "src") }, interopDefault: true, cache: false });
const route = jiti(path.join(root, "src/app/api/connect/enquiry/route.ts"));
const alias = jiti(path.join(root, "src/app/api/chloe/enquiry/route.ts"));
const engine = jiti(path.join(root, "src/lib/connect/engine.ts"));
const answers = jiti(path.join(root, "src/lib/connect/answers.ts"));
const interp = jiti(path.join(root, "src/lib/connect/interpret.ts"));
const text = jiti(path.join(root, "src/lib/connect/text.ts"));
const routes = jiti(path.join(root, "src/lib/connect/routes.ts"));
const leads = jiti(path.join(root, "src/lib/connect/leads.ts"));
const journeys = jiti(path.join(root, "src/lib/connect/journeys.ts"));
const types = jiti(path.join(root, "src/lib/connect/types.ts"));
const pricing = jiti(path.join(root, "src/data/pricing.ts"));
const booking = jiti(path.join(root, "src/data/booking.ts"));
const hr = jiti(path.join(root, "src/lib/schoolHrPricing.ts"));

let fetchCalls = [];
let fetchImpl = null;
globalThis.fetch = async (url, init = {}) => {
  fetchCalls.push({ url: String(url), init, body: init.body ? JSON.parse(init.body) : undefined });
  if (!fetchImpl) throw new Error(`Unexpected network call to ${url}`);
  return fetchImpl(String(url), init);
};
const resendOk = () => {
  fetchImpl = async () => new Response(JSON.stringify({ id: "mock" }), { status: 200 });
};
function setEnv(o = {}) {
  for (const k of ["RESEND_API_KEY", "RESEND_FROM_EMAIL"]) delete process.env[k];
  Object.assign(process.env, o);
}
const logged = [];
console.error = (...a) => logged.push(a.join(" "));

const results = [];
async function test(name, fn) {
  fetchCalls = [];
  fetchImpl = null;
  logged.length = 0;
  try {
    await fn();
    results.push(true);
    console.log(`  ✓ ${name}`);
  } catch (e) {
    results.push(false);
    console.log(`  ✗ ${name}\n    ${e?.stack?.split("\n").slice(0, 4).join("\n    ")}`);
  }
}

let ip = 1;
const req = (body, headers = {}, url = "https://catchzone.co.uk/api/connect/enquiry") =>
  new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `198.18.9.${ip++}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const valid = {
  topic: "mobile-app",
  recommended: ["mobile-app", "essential-website"],
  name: "Sam\r\nBcc: victim@example.org",
  organisation: "Sam’s Gym",
  email: "sam@example.org",
  phone: "+44 7700 900123",
  contactPreference: "phone",
  message: "An app for our members <script>alert(1)</script>",
  timescale: "1-3-months",
  budget: "3500-6500",
  page: "/pricing",
  submissionId: "connect-submission-0001",
};

/* ------------------------------------------------------------------ */
console.log("\nConnect enquiry route (Resend mocked — no email is sent)");

await test("valid enquiry → one Resend call: fixed inbox, Reply-To visitor, approved subject, all fields + source", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const res = await route.POST(req(valid));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(fetchCalls.length, 1);
  const { url, init, body } = fetchCalls[0];
  assert.equal(url, "https://api.resend.com/emails");
  assert.deepEqual(body.to, ["info@catchzone.co.uk"]);
  assert.equal(body.reply_to, "sam@example.org");
  assert.equal(body.subject, "New CatchZone Enquiry — Android & iOS App — CatchZone Connect");
  assert.equal(init.headers["Idempotency-Key"], "connect-enquiry/connect-submission-0001");
  for (const s of [
    "Name: Sam Bcc: victim@example.org",
    "Business or organisation: Sam’s Gym",
    "Email: sam@example.org",
    "Phone: +44 7700 900123",
    "Preferred contact: Phone",
    "Selected service: Android & iOS App",
    "Recommended in conversation: Android & iOS App · Essential Business Website",
    "Preferred timescale: Within 1–3 months",
    "Indicative budget: £3,500 – £6,500",
    "Enquiry source: CatchZone Connect (website concierge)",
    "Page: catchzone.co.uk/pricing",
    "Submitted: ",
  ]) {
    assert.ok(body.text.includes(s), `missing "${s}"`);
  }
});

await test("escaping: HTML escaped, CR/LF stripped, subject never contains visitor text", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  await route.POST(req(valid));
  const { body } = fetchCalls[0];
  assert.ok(!/[\r\n]/.test(body.subject));
  assert.ok(!body.html.includes("<script>"));
  assert.ok(body.html.includes("&lt;script&gt;"));
  assert.ok(!body.subject.includes("Sam"));
});

await test("optional fields may be omitted; unknown timescale/budget/page/recommended values are dropped, not echoed", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const res = await route.POST(
    req({ ...valid, phone: "", contactPreference: undefined, organisation: "", timescale: "<b>now</b>", budget: "1m", page: "https://evil.example/x", recommended: ["<img>", "crypto", 42] }),
  );
  assert.equal(res.status, 200);
  const { body } = fetchCalls[0];
  for (const s of ["Phone: Not provided", "Preferred contact: Email", "Business or organisation: Not provided", "Preferred timescale: Not provided", "Indicative budget: Not provided", "Page: Not recorded"]) {
    assert.ok(body.text.includes(s), s);
  }
  assert.ok(!body.text.includes("Recommended in conversation"));
  assert.ok(!body.html.includes("evil.example"));
  assert.ok(!body.html.includes("&lt;img&gt;"));
});

await test("recommended services: whitelisted, de-duplicated, at most four", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  await route.POST(req({ ...valid, recommended: ["ai-receptionist", "ai-receptionist", "essential-website", "business-automation", "automation-review", "complete-ecosystem"] }));
  const line = fetchCalls[0].body.text.split("\n").find((l) => l.startsWith("Recommended in conversation:"));
  assert.equal(line, "Recommended in conversation: AI Receptionist · Essential Business Website · Business Automation · Business Automation Review");
});

await test("topics: every catalogue offer, call, general and approved combinations are labelled from the whitelist", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const cases = [
    [{ topic: "voice" }, "CatchZone Voice"],
    [{ topic: "school-hr" }, "CatchZone School HR"],
    [{ topic: "ai-receptionist" }, "AI Receptionist"],
    [{ topic: "essential-care" }, "Essential Care"],
    [{ topic: "call" }, "Call request"],
    [{ topic: "general" }, "General enquiry"],
    [{ topic: "combination", combination: ["web-application", "business-system"] }, "Web Application + Business Platform (combined build)"],
    [{ topic: "combination", combination: ["premium-website", "complete-ecosystem"] }, "Combined build"],
  ];
  for (const [extra, label] of cases) {
    fetchCalls = [];
    await route.POST(req({ ...valid, ...extra }));
    assert.equal(fetchCalls[0].body.subject, `New CatchZone Enquiry — ${label} — CatchZone Connect`);
  }
  for (const o of pricing.offers) assert.ok(leads.isLeadTopic(o.id), o.id);
});

await test("School HR: staff validated with the shared parser; published estimate uses the shared calculation", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  await route.POST(req({ ...valid, topic: "school-hr", staff: "80" }));
  const t = fetchCalls[0].body.text;
  assert.ok(t.includes("Number of staff: 80"));
  assert.ok(t.includes("Published list-price estimate: Essentials £1,680 a year · Standard £2,064 a year + onboarding from £350"), t);
  fetchCalls = [];
  await route.POST(req({ ...valid, topic: "school-hr", staff: 20 }));
  assert.ok(fetchCalls[0].body.text.includes("Essentials £600 a year (minimum fee) · Standard £750 a year (minimum fee)"));
  fetchCalls = [];
  await route.POST(req({ ...valid, topic: "mobile-app", staff: "80" }));
  assert.ok(!fetchCalls[0].body.text.includes("Number of staff"), "staff only travels with School HR enquiries");
  for (const bad of ["-3", "2.5", "lots", "999999"]) {
    const res = await route.POST(req({ ...valid, topic: "school-hr", staff: bad }));
    assert.equal(res.status, 400, bad);
    assert.equal((await res.json()).reason, "invalid_staff");
  }
});

await test("validation: missing name/email (message only for a general enquiry), bad email, unknown topic or preference, bad phone, phone preference without phone → 400, nothing sent", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  for (const [bad, reason] of [
    [{ ...valid, name: " " }, "missing_fields"],
    [{ ...valid, email: "nope" }, "missing_fields"],
    [{ ...valid, topic: "general", message: "" }, "missing_fields"],
    [{ ...valid, topic: "crypto" }, "missing_fields"],
    [{ ...valid, topic: "__proto__" }, "missing_fields"],
    [{ ...valid, topic: undefined }, "missing_fields"],
    [{ ...valid, contactPreference: "carrier-pigeon" }, "missing_fields"],
    [{ ...valid, phone: "call me maybe" }, "invalid_phone"],
    [{ ...valid, phone: "", contactPreference: "phone" }, "phone_required"],
  ]) {
    const res = await route.POST(req(bad));
    assert.equal(res.status, 400, JSON.stringify(bad).slice(0, 80));
    assert.equal((await res.json()).reason, reason);
  }
  assert.equal(fetchCalls.length, 0);
});

await test("oversized bodies are refused before parsing (413), nothing sent", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const res = await route.POST(req({ ...valid, message: "x".repeat(40 * 1024) }));
  assert.equal(res.status, 413);
  assert.equal((await res.json()).reason, "too_large");
  assert.equal(fetchCalls.length, 0);
});

await test("length limits: long message truncated to 3000 chars; long organisation trimmed", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  await route.POST(req({ ...valid, message: "x".repeat(10000), organisation: "o".repeat(500) }));
  const t = fetchCalls[0].body.text;
  assert.ok(t.includes("x".repeat(3000)));
  assert.ok(!t.includes("x".repeat(3001)));
  assert.ok(!t.includes("o".repeat(161)));
});

await test("honeypot → generic success, nothing sent; JSON-only, same-origin guard", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  assert.equal((await route.POST(req({ ...valid, cz_hp: "spam" }))).status, 200);
  assert.equal((await route.POST(req(valid, { "content-type": "text/plain" }))).status, 415);
  assert.equal((await route.POST(req("{bad"))).status, 400);
  assert.equal((await route.POST(req("[1,2]"))).status, 400);
  assert.equal((await route.POST(req(valid, { "sec-fetch-site": "cross-site" }))).status, 403);
  assert.equal(fetchCalls.length, 0);
});

await test("never false success: no key → 503 unconfigured; Resend failure/outage → 502; key never logged", async () => {
  setEnv({});
  let res = await route.POST(req(valid));
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { ok: false, reason: "unconfigured" });
  setEnv({ RESEND_API_KEY: "re_secret_value" });
  fetchImpl = async () => new Response(JSON.stringify({ message: "nope" }), { status: 422 });
  res = await route.POST(req(valid));
  assert.equal(res.status, 502);
  fetchImpl = async () => {
    throw new TypeError("network");
  };
  res = await route.POST(req(valid));
  assert.equal(res.status, 502);
  assert.ok(!logged.join(" ").includes("re_secret_value"));
});

await test("duplicate protection: the same submission id gives the same Idempotency-Key", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  await route.POST(req(valid));
  await route.POST(req(valid));
  assert.equal(fetchCalls[0].init.headers["Idempotency-Key"], fetchCalls[1].init.headers["Idempotency-Key"]);
});

await test("rate limit: sixth request from one IP within 10 minutes → 429", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await route.POST(req(valid, { "x-forwarded-for": "203.0.113.78" }))).status);
  assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429]);
});

await test("compatibility: /api/chloe/enquiry is the same handler (old payloads still deliver, labelled Connect)", async () => {
  assert.equal(alias.POST, route.POST);
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const res = await alias.POST(req({ topic: "premium-website", name: "Old", email: "old@example.org", message: "Hi", budget: "under-5k", timescale: "asap" }, {}, "https://catchzone.co.uk/api/chloe/enquiry"));
  assert.equal(res.status, 200);
  assert.ok(fetchCalls[0].body.text.includes("Indicative budget: Under £5k"));
});

/* ------------------------------------------------------------------ */
console.log("\nMandatory restaurant conversation (§13G)");

const fresh = (pathname = "/") => engine.startConversation(pathname).state;
const say = (t) => t.reply.say.join(" ");
const offersOf = (t) => (t.reply.cards ?? []).map((c) => c.offer);
const actionLabels = (t) => t.reply.actions.map((a) => a.label);

await test("“I run a restaurant and need a website.” → exact question and the five options", async () => {
  const t = engine.respond("I run a restaurant and need a website.", fresh(), "/");
  assert.equal(t.reply.say[0], "We can help with that. What would you like customers to do on your website?");
  assert.deepEqual(t.reply.multi.options.map((o) => o.label), ["View menus and opening hours", "Reserve tables", "Order online", "Find you and get in touch", "Something more bespoke"]);
  assert.deepEqual(actionLabels(t), ["Explore a more advanced solution", "I already have a website"]);
});

await test("menus + table bookings → “Essential Business Website — from £750.” with the four points, scoping note and four next steps", async () => {
  const first = engine.respond("I run a restaurant and need a website.", fresh(), "/");
  const t = engine.chooseOptions("hospitality", ["menus", "tables"], first.state);
  assert.deepEqual(offersOf(t), ["essential-website"]);
  assert.equal(answers.cardHeadline("essential-website"), "Essential Business Website — from £750.");
  const card = t.reply.cards[0];
  assert.deepEqual(card.points, ["Mobile-friendly restaurant website", "Menu and business information", "Contact details", "Existing booking service link or supported embed"]);
  assert.match(card.note, /custom booking system or advanced ordering integration is separately scoped/i);
  for (const l of ["Compare with a bespoke website (from £3,500)", "Explore relevant work", "Request a quotation", "Arrange a consultation", "Automate bookings and enquiries"]) assert.ok(actionLabels(t).includes(l), l);
  assert.equal(t.reply.actions[0].kind, "quote");
  assert.equal(t.reply.actions[0].topic, "essential-website");
  assert.equal(t.state.topic, "essential-website");
  // Typed with misspellings, in one message, it reaches the same recommendation.
  const typed = engine.respond("i need a webiste for my resturant with menus and table bookings", fresh(), "/");
  assert.deepEqual(offersOf(typed), ["essential-website"]);
});

await test("“I run a takeaway and keep missing calls when we're busy.” → hospitality + missed calls, simplest first, no expensive package", async () => {
  const t = engine.respond("I run a takeaway and keep missing calls when we're busy.", fresh(), "/");
  assert.ok(t.reply.heard.includes("Takeaway") && t.reply.heard.includes("Missed calls"));
  const o = offersOf(t);
  assert.equal(o[0], "ai-receptionist");
  assert.ok(o.includes("business-automation"));
  assert.ok(o.includes("essential-website"));
  assert.ok(!o.some((id) => ["complete-ecosystem", "premium-website", "business-system", "web-application"].includes(id)));
  assert.match(say(t), /simplest/i);
  // With an existing website, the website card is left out.
  const has = engine.respond("We have a website but our takeaway keeps missing calls", fresh(), "/");
  assert.ok(!offersOf(has).includes("essential-website"));
});

/* ------------------------------------------------------------------ */
await test("restaurant: contact only → Essential; bespoke → Professional Bespoke first with Essential as the simpler option", async () => {
  const first = engine.respond("I run a restaurant and need a website.", fresh(), "/");
  const contact = engine.chooseOptions("hospitality", ["menus", "contact"], first.state);
  assert.deepEqual(offersOf(contact), ["essential-website"]);
  assert.match(say(contact), /linked or embedded/);
  const bespoke = engine.chooseOptions("hospitality", ["bespoke"], first.state);
  assert.deepEqual(offersOf(bespoke), ["premium-website", "essential-website"]);
  assert.equal(bespoke.state.topic, "premium-website");
  assert.equal(engine.optionEcho(["menus", "contact"]), "View menus and opening hours · Find you and get in touch");
});

await test("restaurant + missed calls mentioned earlier → the AI Receptionist joins the website recommendation", async () => {
  const first = engine.respond("I run a restaurant and keep missing calls, and I need a website.", fresh(), "/");
  const state = { ...first.state, problems: [...new Set([...first.state.problems, "missed-calls"])] };
  const t = engine.chooseOptions("hospitality", ["menus", "tables"], state);
  assert.deepEqual(offersOf(t), ["essential-website", "ai-receptionist"]);
});

console.log("\nEnquiry context (§8I) — carried into the form, payload and email");

await test("a recommendation is never relabelled “General enquiry”: compare → “Request a quotation” keeps Essential", async () => {
  let t = engine.respond("I run a restaurant and need a website.", fresh(), "/");
  t = engine.chooseOptions("hospitality", ["menus", "tables"], t.state);
  t = engine.chooseStep("compare:websites", t.state);
  const generalQuote = t.reply.actions.find((a) => a.kind === "quote");
  assert.equal(generalQuote.topic, "general");
  const ctx = leads.enquiryContext({ topic: generalQuote.topic }, t.state);
  assert.equal(ctx.topic, "essential-website");
  assert.equal(leads.enquiryServiceLabel(ctx.topic), "Essential Business Website");
  assert.equal(ctx.businessType, "Restaurant");
  assert.deepEqual([...ctx.features].sort(), ["bookings", "menus"]);
  assert.deepEqual(ctx.recommended, ["essential-website"]);
  // Speak to someone → "Leave my details" also keeps the recommendation.
  const human = engine.chooseStep("human", t.state);
  assert.equal(leads.enquiryContext({ topic: human.reply.actions[0].topic }, t.state).topic, "essential-website");
  // With nothing recommended yet, a general enquiry stays general.
  assert.equal(leads.enquiryContext({ topic: "general" }, fresh()).topic, "general");
});

await test("context carries budget, staff and licence, and approved combinations", async () => {
  const t = engine.respond("I need a website and my budget is around £800.", fresh(), "/");
  assert.equal(leads.enquiryContext({ topic: t.state.topic }, t.state).budget, "500-1k");
  const hr = leads.enquiryContext({ topic: "school-hr", staff: 85, plan: "standard" }, fresh());
  assert.equal(hr.staff, 85);
  assert.equal(hr.plan, "standard");
  const combo = engine.respond("I need an app and a website for my gym", fresh(), "/");
  const comboQuote = combo.reply.actions.find((a) => a.kind === "quote" && a.topic === "combination");
  assert.deepEqual(comboQuote.combination, ["premium-website", "mobile-app"]);
  const ctx = leads.enquiryContext({ topic: "combination", combination: comboQuote.combination }, combo.state);
  assert.equal(leads.enquiryServiceLabel(ctx.topic, ctx.combination), "Bespoke Website + Android & iOS App (combined build)");
  // An unapproved pair falls back to the recommendation, never an invented combination.
  assert.notEqual(leads.enquiryContext({ topic: "combination", combination: ["voice", "school-hr"] }, combo.state).topic, "combination");
});

await test("end to end (mocked Resend): service, business type, features, needs, budget reach the email; unknown ids dropped", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const res = await route.POST(
    req({
      ...valid,
      topic: "essential-website",
      recommended: ["essential-website"],
      businessType: "Restaurant <b>\r\nBcc: x@example.org",
      features: ["menus", "bookings", "not-a-feature", "__proto__"],
      problems: ["missed-calls", "constructor"],
      budget: "500-1k",
      message: "",
    }),
  );
  assert.equal(res.status, 200);
  const { body } = fetchCalls[0];
  assert.equal(body.subject, "New CatchZone Enquiry — Essential Business Website — CatchZone Connect");
  for (const s of [
    "Selected service: Essential Business Website",
    "Type of business: Restaurant <b> Bcc: x@example.org",
    "Features wanted: Menus · Online bookings",
    "Challenges mentioned: Missed calls",
    "Indicative budget: £500 – £1,000",
    "Requirements:\nNot provided",
  ]) assert.ok(body.text.includes(s), `missing "${s}"\n${body.text}`);
  assert.ok(!body.text.includes("General enquiry"));
  assert.ok(!body.text.includes("not-a-feature") && !body.text.includes("constructor"));
  assert.ok(body.html.includes("Restaurant &lt;b&gt;"));
});

await test("end to end (mocked Resend): combined build and School HR licence labels", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  let res = await route.POST(req({ ...valid, topic: "combination", combination: ["premium-website", "mobile-app"] }));
  assert.equal(res.status, 200);
  assert.equal(fetchCalls[0].body.subject, "New CatchZone Enquiry — Bespoke Website + Android & iOS App (combined build) — CatchZone Connect");
  fetchCalls = [];
  res = await route.POST(req({ ...valid, topic: "school-hr", staff: "85", plan: "standard", budget: "" }));
  assert.equal(res.status, 200);
  const text = fetchCalls[0].body.text;
  assert.ok(text.includes("Licence: School HR Standard"), text);
  assert.ok(text.includes("Number of staff: 85"));
  fetchCalls = [];
  // A plan on a non-School-HR enquiry is ignored.
  await route.POST(req({ ...valid, plan: "standard" }));
  assert.ok(!fetchCalls[0].body.text.includes("Licence:"));
});

console.log("\nAcceptance conversations (§13H)");

const cases = [
  ["I am a driving instructor and can't answer my phone during lessons.", (t) => { assert.deepEqual(offersOf(t), ["ai-receptionist"]); assert.match(t.reply.cards[0].why, /teaching|lessons/); }],
  ["We run a school with 85 staff and need to manage leave and additional hours.", (t) => { assert.equal(t.reply.calculator.staff, 85); assert.match(say(t), /£1,785 on Essentials/); assert.match(say(t), /£2,193 on Standard/); assert.match(say(t), /Leave and additional hours/); }],
  ["My customers speak German and Spanish.", (t) => { assert.match(say(t), /German and Spanish are both on CatchZone Voice’s supported language list/); assert.ok(t.reply.actions.some((a) => a.step === "voice:start")); assert.ok(t.reply.actions.some((a) => a.step === "ai:assistant")); }],
  ["I spend hours copying enquiries into Excel.", (t) => { assert.deepEqual(offersOf(t), ["business-automation", "automation-review"]); assert.match(say(t), /spreadsheet or CRM/); }],
  ["I have a website already but it's slow.", (t) => { assert.deepEqual(offersOf(t), ["website-health-check", "website-improvement"]); }],
  ["I need a website and my budget is around £800.", (t) => { assert.deepEqual(offersOf(t), ["essential-website"]); assert.match(say(t), /fits a budget of around £800/); assert.match(say(t), /above a budget/); }],
  ["Can you maintain the website after you've built it?", (t) => { assert.match(t.reply.say[0], /^Yes\./); assert.equal(t.reply.compare.columns.length, 3); assert.deepEqual(t.reply.compare.rows[0].values, ["£49 / month", "£99 / month", "From £249 / month"]); }],
  ["What's the difference between an AI receptionist and CatchZone Voice?", (t) => { assert.equal(t.reply.compare.title, "AI Receptionist or CatchZone Voice?"); }],
  ["Can I book a call?", (t) => { assert.match(say(t), /isn’t open just yet/); assert.ok(!/booked|confirmed/i.test(say(t).replace(/can’t book/, ""))); assert.ok(t.reply.actions.some((a) => a.kind === "quote" && a.topic === "call")); assert.ok(t.reply.actions.some((a) => a.kind === "nav" && a.route === "consultation")); }],
  ["Show me your published mobile apps.", (t) => { assert.equal(t.reply.apps, true); }],
  ["Take me to School HR pricing.", (t) => { assert.equal(t.reply.go, "school-hr-pricing"); assert.equal(routes.routeTarget("school-hr-pricing").href, "/school-hr#packages"); }],
  ["What can you do for under £500?", (t) => { const labels = t.reply.prices.map((p) => p.label); assert.deepEqual(labels.slice(0, 4), ["Website Health Check", "Business Automation Review", "Website Improvement Package", "AI Website Assistant"]); assert.ok(!labels.includes("Business Automation"), "from £500 is not under £500"); assert.ok(!labels.includes("Essential Business Website")); }],
  ["I don't need a new website, just something that answers customer questions.", (t) => { assert.equal(offersOf(t)[0], "ai-assistant"); assert.match(t.reply.say[0], /You don’t need a new website/); assert.ok(!offersOf(t).includes("essential-website")); }],
];
for (const [message, check] of cases) await test(`“${message}”`, async () => check(engine.respond(message, fresh(), "/")));

await test("spelling variations reach the same answers", async () => {
  const same = [
    ["need a reseptionist for my plumbing business", "ai-receptionist"],
    ["website maintenence plans", null, "care"],
    ["can you automaton my invoices", "business-automation"],
    ["I need a chatbot on my webiste", "ai-assistant"],
    ["our resturant keeps missing calls", "ai-receptionist"],
    ["my websit is reallly slow", "website-health-check"],
  ];
  for (const [msg, offer, kind] of same) {
    const t = engine.respond(msg, fresh(), "/");
    if (offer) assert.equal(offersOf(t)[0], offer, msg);
    if (kind === "care") assert.equal(t.reply.compare?.title, "Care plans compared", msg);
  }
  // Scoped tolerance: ordinary words are never "corrected" into key terms.
  assert.equal(text.normalise("I'm looking for cooking classes").trim(), "i am looking for cooking classes");
  assert.ok(!text.normalise("important instructions").includes("instructor"));
});

await test("multiple requirements in one message: website + app uses the approved combined-build price", async () => {
  const t = engine.respond("I need an app and a website for my gym", fresh(), "/");
  assert.deepEqual(offersOf(t), ["mobile-app", "essential-website"]);
  assert.deepEqual(t.reply.prices.map((p) => p.price), ["From £7,200"]);
  const t2 = engine.respond("we need a web app and a mobile app", fresh(), "/");
  assert.deepEqual(t2.reply.prices.map((p) => p.price), ["From £7,600"]);
});

await test("services named by their catalogue name: quote opens the enquiry for that service; price shows its card", async () => {
  let t = engine.respond("I want a quote for an essential website", fresh(), "/");
  assert.equal(t.reply.lead, "essential-website");
  assert.deepEqual(offersOf(t), ["essential-website"]);
  t = engine.respond("can I get a quote for the bespoke website please", fresh(), "/");
  assert.equal(t.reply.lead, "premium-website");
  t = engine.respond("how much is Business Care?", fresh(), "/");
  assert.deepEqual(offersOf(t), ["business-care"]);
  assert.equal(t.reply.lead, undefined);
  t = engine.respond("what does the business automation review cost", fresh(), "/");
  assert.deepEqual(offersOf(t), ["automation-review"], "the longer name wins");
  t = engine.respond("price of an AI receptionist and an AI website assistant", fresh(), "/");
  assert.deepEqual(offersOf(t), ["ai-receptionist", "ai-assistant"], "in the order mentioned");
  t = engine.respond("I don't need a mobile app, how much is a web app", fresh(), "/");
  assert.deepEqual(offersOf(t), ["web-application"]);
  // School HR keeps its own calculator journey.
  t = engine.respond("how much is School HR", fresh(), "/");
  assert.equal(t.state.awaiting, "headcount");
});

await test("follow-ups use conversation context (headcount answer, price, yes please, cheaper)", async () => {
  let t = engine.chooseStep("hr:start", fresh());
  assert.equal(t.state.awaiting, "headcount");
  t = engine.respond("85", t.state, "/");
  assert.equal(t.reply.calculator.staff, 85);

  t = engine.respond("I run a restaurant and need a website.", fresh(), "/");
  t = engine.chooseOptions("hospitality", ["menus", "tables"], t.state);
  t = engine.respond("how much is that?", t.state, "/");
  assert.deepEqual(offersOf(t), ["essential-website"]);
  t = engine.respond("yes please", t.state, "/");
  assert.equal(t.reply.lead, "essential-website");

  t = engine.chooseStep("website:bespoke", fresh());
  t = engine.respond("anything cheaper?", t.state, "/");
  assert.deepEqual(offersOf(t), ["essential-website"]);

  // Industry from an earlier message shapes a later one.
  t = engine.respond("I run a takeaway", fresh(), "/");
  assert.match(say(t), /what would help your takeaway most/i);
  t = engine.respond("we keep missing calls", t.state, "/");
  assert.equal(offersOf(t)[0], "ai-receptionist");
  assert.ok(offersOf(t).includes("business-automation"));
});

await test("uncertain input gets one clarifying question, never an invented service", async () => {
  for (const msg of ["purple elephants", "asdfgh", "", "can you do something about it"]) {
    const t = engine.respond(msg, fresh(), "/");
    assert.equal(t.reply.cards, undefined, msg);
    assert.ok(t.reply.say.length <= 2, msg);
    assert.ok(t.reply.actions.length > 0, msg);
  }
  const industry = engine.respond("we're an estate agent", fresh(), "/");
  assert.equal(industry.reply.say.filter((s) => s.includes("?")).length, 1);
});

/* ------------------------------------------------------------------ */
console.log("\nInterpretation: budgets, headcount, negations");

await test("budget expressions", async () => {
  const b = (s, awaiting) => interp.parseBudget(text.normalise(s), awaiting);
  assert.deepEqual(b("my budget is £500"), { amount: 500, mode: "exact", monthly: false });
  assert.equal(b("500 pounds").amount, 500);
  assert.equal(b("about £750").mode, "around");
  assert.equal(b("£1k").amount, 1000);
  assert.equal(b("£1,000").amount, 1000);
  assert.deepEqual(b("under a thousand"), { amount: 1000, mode: "max", monthly: false });
  assert.deepEqual(b("around two grand"), { amount: 2000, mode: "around", monthly: false });
  assert.equal(b("£79 a month").monthly, true);
  assert.equal(interp.interpret("monthly support budget of £100").budget.monthly, true);
  assert.equal(interp.interpret("monthly support budget").monthlyBudgetMentioned, true);
  assert.equal(b("850", true).amount, 850);
});

await test("numbers that are not budgets: headcount, locations, hours, languages", async () => {
  for (const s of ["we have 85 staff", "3 locations", "about 2 hours a week", "we speak 4 languages", "120 pupils", "it takes 10 minutes"]) {
    assert.equal(interp.interpret(s).budget, undefined, s);
  }
  assert.equal(interp.interpret("we have 85 staff").headcount, 85);
  assert.equal(interp.interpret("a staff of 120").headcount, 120);
  assert.equal(interp.interpret("85", { awaiting: "headcount" }).headcount, 85);
  assert.equal(interp.interpret("85", { awaiting: "headcount" }).budget, undefined);
  assert.equal(interp.interpret("85").headcount, undefined);
});

await test("negative constraints and existing software", async () => {
  const a = interp.interpret("I don't need an app");
  assert.deepEqual(a.negated, ["mobile-app"]);
  assert.ok(!a.services.includes("mobile-app"));
  assert.equal(interp.interpret("I already have a website").hasWebsite, true);
  assert.equal(interp.interpret("we don't have a website yet").noWebsite, true);
  assert.ok(interp.interpret("we use Excel and HubSpot").features.includes("crm"));
  const none = engine.respond("I don't need an app", fresh(), "/");
  assert.match(say(none), /no app/i);
});

await test("industries, problems and features from the brief are all recognised", async () => {
  const industries = {
    restaurant: "our restaurant", cafe: "a café", takeaway: "my takeaway", hotel: "our hotel", travel: "a travel company",
    "primary-school": "a primary school", "secondary-school": "a secondary school", "academy-trust": "an academy trust",
    "estate-agent": "an estate agent", property: "a property business", electrician: "an electrician", plumber: "a plumber",
    trades: "a tradesman", "driving-instructor": "a driving instructor", "driving-school": "a driving school", retail: "a retailer",
    ecommerce: "an e-commerce business", professional: "an accountancy", "customer-service": "our customer service team", "contact-centre": "a contact centre",
  };
  for (const [id, phrase] of Object.entries(industries)) assert.ok(interp.interpret(`We are ${phrase}`).industries.includes(id), id);
  const problems = {
    "missed-calls": "we miss calls", paperwork: "too much paperwork", "repetitive-admin": "repetitive admin", copying: "copying data into a spreadsheet",
    "outdated-website": "our website looks dated", "slow-website": "the website is slow", "broken-forms": "our contact form is broken",
    scheduling: "appointment scheduling", "customer-questions": "customers ask the same questions", multilingual: "customers in other languages",
    "staff-requests": "leave requests", "approval-delays": "approvals take forever", reporting: "reporting is hard", "disconnected-systems": "our systems don't talk to each other",
  };
  for (const [id, phrase] of Object.entries(problems)) assert.ok(interp.interpret(phrase).problems.includes(id), id);
  const features = {
    bookings: "online bookings", menus: "a menu", ordering: "order online", payments: "take payments", forms: "online forms", accounts: "customer accounts",
    notifications: "push notifications", reminders: "reminders", "staff-management": "staff rotas", dashboards: "a dashboard", translation: "translation",
    "phone-answering": "call answering", documents: "documents", crm: "CRM integration", calendars: "calendar", reporting: "reports",
  };
  for (const [id, phrase] of Object.entries(features)) assert.ok(interp.interpret(phrase).features.includes(id), id);
});

/* ------------------------------------------------------------------ */
console.log("\nPricing, routes and booking");

/** Every £ figure the catalogue, combinations and School HR maths can produce. */
function allowedFigures() {
  const out = new Set();
  const add = (n) => out.add(pricing.formatGBP(n));
  for (const o of pricing.offers) {
    const p = o.price;
    for (const k of ["amount", "setup", "monthly", "perEmployeeMonthly", "minimumAnnual"]) if (typeof p[k] === "number") add(p[k]);
  }
  for (const c of pricing.combinations) add(c.from);
  add(hr.SCHOOL_HR_ONBOARDING_FROM);
  for (const plan of Object.values(hr.SCHOOL_HR_PLANS)) {
    add(plan.perEmployeeMonthly);
    add(plan.minimumAnnual);
  }
  add(pricing.ADDITIONAL_WORK_HOURLY);
  return out;
}

await test("every prepared step uses central prices only, and every card is a catalogue offer", async () => {
  const allowed = allowedFigures();
  const state = { ...types.EMPTY_STATE };
  for (const [id, build] of Object.entries(answers.STEPS)) {
    const reply = build(state);
    const blob = JSON.stringify(reply) + (reply.cards ?? []).map((c) => answers.cardHeadline(c.offer)).join(" ");
    for (const m of blob.matchAll(/£\d{1,3}(?:,\d{3})*(?:\.\d{2})?/g)) assert.ok(allowed.has(m[0]), `${id}: unexpected figure ${m[0]}`);
    for (const c of reply.cards ?? []) assert.ok(pricing.offerById(c.offer), `${id}: unknown offer ${c.offer}`);
  }
  assert.ok(!/loveholidays/i.test(JSON.stringify(Object.values(answers.STEPS).map((b) => b(state)))));
});

await test("card headlines read from the catalogue (“From” pricing)", async () => {
  assert.equal(answers.cardHeadline("ai-receptionist"), "AI Receptionist — from £595 + from £99 / month.");
  assert.equal(answers.cardHeadline("website-health-check"), "Website Health Check — £150 fixed price.");
  assert.equal(answers.cardHeadline("complete-ecosystem"), "Complete Digital Ecosystem — from £18,000.");
  assert.equal(answers.cardHeadline("voice"), "CatchZone Voice — tailored quotation.");
});

await test("School HR acceptance figures through Connect", async () => {
  const expect = { 20: ["£600", "£750"], 80: ["£1,680", "£2,064"], 100: ["£2,100", "£2,580"] };
  for (const [n, [e, s]] of Object.entries(expect)) {
    const t = answers.schoolHrEstimate(Number(n), { ...types.EMPTY_STATE });
    assert.ok(t.say.join(" ").includes(`${e} on Essentials`), n);
    assert.ok(t.say.join(" ").includes(`${s} on Standard`), n);
  }
  assert.ok(answers.schoolHrEstimate(80, { ...types.EMPTY_STATE }).say.join(" ").includes("first-year estimate on Essentials is £2,030"));
});

await test("conversation graph: every step target exists, every prepared step is reachable", async () => {
  const state = { ...types.EMPTY_STATE };
  const reachable = new Set(["start"]);
  const queue = ["start"];
  for (const step of Object.values(journeys.JOURNEYS)) if (!reachable.has(step)) { reachable.add(step); queue.push(step); }
  const replies = [engine.openingReply("/"), ...["/school-hr", "/voice", "/pricing", "/work", "/services/ai-assistants", "/services/maintenance", "/services/web", "/services/apps"].map((p) => engine.openingReply(p))];
  for (const r of replies) for (const a of r.actions) if (a.kind === "step" && !reachable.has(a.step)) { reachable.add(a.step); queue.push(a.step); }
  while (queue.length) {
    const id = queue.shift();
    assert.ok(answers.STEPS[id], `missing step ${id}`);
    for (const a of answers.STEPS[id](state).actions) {
      if (a.kind === "step" && !reachable.has(a.step)) {
        reachable.add(a.step);
        queue.push(a.step);
      }
    }
  }
  // Reachable by typing or by the multiple-choice question rather than a button.
  const fresh0 = engine.startConversation("/").state;
  const viaTyping = { bookings: "Can customers book online?", "voice:languages": "Do you support French and Italian?" };
  for (const [stepId, message] of Object.entries(viaTyping)) {
    const t = engine.respond(message, fresh0, "/");
    assert.equal(t.state.step, stepId, message);
    reachable.add(stepId);
  }
  for (const [selected, stepId] of [[["menus"], "hosp:essential"], [["ordering"], "hosp:ordering"]]) {
    assert.equal(engine.chooseOptions("hospitality", selected, fresh0).state.step, stepId);
    reachable.add(stepId);
  }
  for (const id of Object.keys(answers.STEPS)) assert.ok(reachable.has(id), `unreachable step ${id}`);
  for (const step of Object.values(journeys.JOURNEYS)) assert.ok(answers.STEPS[step], `journey → ${step}`);
});

/** Does an anchor id exist somewhere in the source (static id, offer anchor or data id)? */
function anchorExists(hash) {
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(tsx?|mdx?)$/.test(e.name)) files.push(p);
    }
  };
  walk(path.join(root, "src"));
  // A literal on a line that sets an element id (static, data-driven or conditional).
  return files
    .filter((f) => !f.includes(`${path.sep}connect${path.sep}`))
    .some((f) => fs.readFileSync(f, "utf8").split("\n").some((l) => l.includes(`"${hash}"`) && /\bid[=:]|anchor:/.test(l)));
}

await test("every allowlisted route is a real page, and every anchor exists", async () => {
  const ids = [...routes.STATIC_ROUTE_IDS, ...pricing.offers.map((o) => routes.OFFER_ROUTE[o.id])];
  for (const slug of ["islamquest", "lumi", "cscs", "rawdah-cycle"]) ids.push(`case:${slug}`);
  for (const id of ids) {
    const target = routes.routeTarget(id);
    assert.ok(target, `route ${id}`);
    const url = new URL(target.href, "https://catchzone.co.uk");
    const page = url.pathname === "/" ? "src/app/page.tsx" : `src/app${url.pathname}/page.tsx`;
    const dynamicCase = url.pathname.startsWith("/work/") && fs.existsSync(path.join(root, "src/app/work/[slug]/page.tsx"));
    assert.ok(fs.existsSync(path.join(root, page)) || dynamicCase, `${id}: no page for ${url.pathname}`);
    if (url.hash) assert.ok(anchorExists(url.hash.slice(1)), `${id}: anchor ${url.hash} not found`);
  }
});

await test("navigation is allowlisted: typed URLs, unknown pages and unknown case studies never navigate", async () => {
  for (const msg of ["take me to https://evil.example", "go to javascript:alert(1)", "open /admin", "take me to the moon", "navigate to ../../etc/passwd"]) {
    const t = engine.respond(msg, fresh(), "/");
    assert.equal(t.reply.go, undefined, msg);
    for (const a of t.reply.actions) if (a.kind === "nav") assert.ok(routes.routeTarget(a.route), msg);
  }
  assert.equal(routes.routeTarget("case:not-a-project"), undefined);
  assert.equal(routes.routeTarget("constructor"), undefined);
  assert.equal(routes.routeFromPhrase("school hr pricing"), "school-hr-pricing");
  assert.equal(routes.routeFromPhrase("islamquest"), "case:islamquest");
});

await test("every action in every reply resolves: routes allowlisted, topics valid, no unconfigured booking buttons", async () => {
  const state = { ...types.EMPTY_STATE, industries: ["restaurant"], offers: ["essential-website"], topic: "essential-website" };
  const replies = Object.values(answers.STEPS).map((b) => b(state));
  for (const r of replies) {
    for (const a of r.actions) {
      if (a.kind === "nav") assert.ok(routes.routeTarget(a.route), a.route);
      if (a.kind === "quote") assert.ok(leads.isLeadTopic(a.topic), a.topic);
      if (a.kind === "book") assert.ok(booking.isBookable(a.event), `book button for unconfigured ${a.event}`);
      if (a.kind === "step") assert.ok(answers.STEPS[a.step], a.step);
    }
    for (const p of r.prices ?? []) assert.ok(routes.routeTarget(p.route), p.route);
    for (const c of r.cards ?? []) if (c.example) assert.ok(routes.routeTarget(c.example.route), c.example.route);
  }
});

await test("page awareness: School HR, Voice, Pricing and portfolio pages get relevant openings", async () => {
  const steps = (p) => engine.openingReply(p).actions.map((a) => a.step ?? a.route ?? a.topic);
  assert.ok(steps("/school-hr").includes("hr:calc"));
  assert.ok(steps("/voice/business").includes("voice-languages"));
  assert.ok(steps("/pricing").includes("compare:websites"));
  assert.ok(steps("/work/islamquest").includes("work:apps"));
  assert.ok(steps("/services/ai-receptionists").includes("ai:receptionist"));
  for (const p of ["/school-hr", "/voice", "/pricing", "/work", "/"]) assert.ok(engine.openingReply(p).say.join(" ").includes("CatchZone Connect"), p);
});

await test("booking: never claims an appointment; configured events only; well-formed Cal.com paths only", async () => {
  const t = engine.chooseStep("book", fresh());
  if (!booking.isBookable("consultation")) {
    assert.match(say(t), /can’t book a time for you directly/);
    assert.ok(!t.reply.actions.some((a) => a.kind === "book"));
  }
  assert.ok(!/(you(’|')re booked|booking confirmed|appointment (is )?confirmed)/i.test(JSON.stringify(Object.values(answers.STEPS).map((b) => b(types.EMPTY_STATE)))));
  const n = booking.normaliseCalLink;
  assert.equal(n("catchzone/intro-call"), "catchzone/intro-call");
  for (const bad of ["", undefined, "javascript:alert(1)", "https://evil.example/a/b", "a", "a/b/c/d", "a/<b>"]) assert.equal(n(bad), null, String(bad));
});

await test("budget bands for the enquiry form map onto the central Start a Project bands", async () => {
  const band = (s) => leads.budgetBand(interp.interpret(s).budget);
  assert.equal(band("around £800"), "500-1k");
  assert.equal(band("under £500"), "under-500");
  assert.equal(band("about two grand"), "1k-3500");
  assert.equal(band("£20k"), "15k-plus");
  assert.equal(band("£99 a month"), "monthly");
  const ids = new Set(leads.BUDGET_OPTIONS.map((o) => o.id));
  for (const b of ["under-500", "500-1k", "1k-3500", "3500-6500", "6500-15k", "15k-plus", "monthly"]) assert.ok(ids.has(b), b);
});

/* ------------------------------------------------------------------ */
console.log("\nSecurity and privacy scans");

const connectFiles = [
  ...fs.readdirSync(path.join(root, "src/lib/connect")).map((f) => `src/lib/connect/${f}`),
  ...fs.readdirSync(path.join(root, "src/components/connect")).map((f) => `src/components/connect/${f}`),
  "src/app/api/connect/enquiry/route.ts",
  "src/lib/email/connectEnquiryEmail.ts",
];

await test("zero generative AI: no AI SDKs, AI hosts or model calls anywhere in Connect", async () => {
  for (const f of connectFiles) {
    const src = fs.readFileSync(path.join(root, f), "utf8");
    // (Words such as "OpenAI" may appear as phrases a visitor types; SDKs, hosts and keys may not.)
    assert.ok(!/from ["'](openai|@anthropic-ai|@google\/generative-ai|@mistralai|cohere-ai|ai)["']|api\.openai\.com|api\.anthropic\.com|generativelanguage\.googleapis|api\.mistral\.ai|api\.cohere|huggingface\.co|api\.together|replicate\.com|_API_KEY/i.test(src), f);
    for (const m of src.matchAll(/fetch\(\s*([^,)]+)/g)) assert.equal(m[1].trim(), '"/api/connect/enquiry"', `${f}: unexpected fetch ${m[1]}`);
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  assert.ok(!deps.some((d) => /openai|anthropic|@google\/generative-ai|langchain|ai-sdk|^ai$/.test(d)), deps.join(","));
});

await test("no persistent browser storage, no HTML injection, no personal details in URLs", async () => {
  for (const f of connectFiles) {
    const src = fs.readFileSync(path.join(root, f), "utf8");
    assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie/.test(src), `${f}: browser storage`);
    assert.ok(!/dangerouslySetInnerHTML|innerHTML|eval\(|new Function/.test(src), `${f}: HTML/code injection risk`);
    assert.ok(!/[?&](name|email|phone)=/.test(src), `${f}: personal details in a URL`);
  }
  // The mailto fallback carries only the topic label, never the visitor's details.
  const lead = fs.readFileSync(path.join(root, "src/components/connect/ConnectLeadForm.tsx"), "utf8");
  const mailto = lead.match(/const mailto = [^\n]+/)[0];
  assert.ok(!/fields\./.test(mailto), mailto);
});

await test("the launcher never opens itself, plays sound or shows badges", async () => {
  const src = fs.readFileSync(path.join(root, "src/components/connect/ConnectLauncher.tsx"), "utf8");
  assert.ok(!/new Audio|\.play\(|badge|online/i.test(src.replace(/no auto-open, badges, sounds or fake "online" status/, "")));
  assert.ok(!/setOpen\(true\)[^]*useEffect\(\(\) => \{\s*setOpen\(true\)/.test(src));
  assert.ok(/Explore with Connect/.test(src));
  const layout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
  assert.ok(layout.includes("<ConnectLauncher />") && !layout.includes("Chloe"));
});

const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
