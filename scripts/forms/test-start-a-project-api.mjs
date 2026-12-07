#!/usr/bin/env node
/**
 * Tests for the Start a Project route (/api/start-a-project). Imports the real
 * route handler and mocks global fetch — NO email is ever sent.
 * Run with: npm run test:forms
 */
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
const jiti = require("jiti")(import.meta.url, { alias: { "@": path.join(root, "src") }, interopDefault: true, cache: false });
const route = jiti(path.join(root, "src/app/api/start-a-project/route.ts"));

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

// Silence the route's expected server-side error logs, but keep them for assertions.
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
    console.log(`  ✗ ${name}\n    ${e?.stack?.split("\n").slice(0, 3).join("\n    ")}`);
  }
}

let ip = 1;
const req = (body, headers = {}) =>
  new Request("https://catchzone.co.uk/api/start-a-project", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `198.18.1.${ip++}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const valid = {
  buildType: "business-system",
  startingPoint: "idea",
  priorities: ["automation", "automation", "bogus"],
  budget: "10k-25k",
  name: "Test\r\nBcc: victim@example.org",
  email: "client@example.org",
  company: "Example <b>Ltd</b>",
  phone: "",
  description: "We need a portal <script>alert(1)</script>",
  submissionId: "test-submission-0001",
};

console.log("\nStart a Project route (Resend mocked — no email is sent)");

await test("valid brief → one Resend call to the fixed inbox, Reply-To the client, default sender", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const res = await route.POST(req(valid));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(fetchCalls.length, 1);
  const { url, init, body } = fetchCalls[0];
  assert.equal(url, "https://api.resend.com/emails");
  assert.deepEqual(body.to, ["info@catchzone.co.uk"]);
  assert.equal(body.reply_to, "client@example.org");
  assert.equal(body.from, "CatchZone Project Brief <brief@catchzone.co.uk>");
  assert.equal(init.headers["Idempotency-Key"], "start-a-project/test-submission-0001");
});

await test("header injection: CR/LF stripped from name/subject; HTML escaped; priorities de-duplicated and whitelisted", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  await route.POST(req(valid));
  const { body } = fetchCalls[0];
  assert.ok(!/[\r\n]/.test(body.subject), body.subject);
  assert.ok(!body.html.includes("<script>"), "script tag must be escaped");
  assert.ok(body.html.includes("&lt;script&gt;"));
  assert.ok(!body.html.includes("<b>Ltd</b>"));
  assert.equal((body.text.match(/Automation/g) || []).length, 1);
  assert.ok(!/bogus/i.test(body.text));
});

await test("RESEND_FROM_EMAIL override is used when well-formed, ignored when it contains a newline", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key", RESEND_FROM_EMAIL: "CatchZone <hello@catchzone.co.uk>" });
  resendOk();
  await route.POST(req(valid));
  assert.equal(fetchCalls[0].body.from, "CatchZone <hello@catchzone.co.uk>");
  setEnv({ RESEND_API_KEY: "re_test_key", RESEND_FROM_EMAIL: "x@catchzone.co.uk\r\nBcc: a@b.c" });
  fetchCalls = [];
  await route.POST(req(valid));
  assert.equal(fetchCalls[0].body.from, "CatchZone Project Brief <brief@catchzone.co.uk>");
});

await test("honeypot filled → generic success, nothing sent", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  const res = await route.POST(req({ ...valid, cz_hp: "https://spam.example" }));
  assert.equal(res.status, 200);
  assert.equal(fetchCalls.length, 0);
});

await test("missing / invalid fields → 400 missing_fields, nothing sent", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  for (const bad of [
    { ...valid, email: "not-an-email" },
    { ...valid, name: "   " },
    { ...valid, description: "" },
    { ...valid, buildType: "rocket" },
    { ...valid, priorities: ["bogus"] },
    { ...valid, budget: undefined },
  ]) {
    const res = await route.POST(req(bad));
    assert.equal(res.status, 400);
    assert.equal((await res.json()).reason, "missing_fields");
  }
  assert.equal(fetchCalls.length, 0);
});

await test("service list: every 2027 service id accepted with its published price basis; legacy 'web-platform' still labelled", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const cases = [
    ["website-health-check", "no-website", "Website Health Check (£150 fixed price)"],
    ["website-improvement", "website-improve", "Website Improvements (£350 fixed price)"],
    ["essential-website", "no-website", "Essential Business Website (from £750)"],
    ["premium-website", "website-replace", "Professional Bespoke Website (from £3,500)"],
    ["automation-review", "enquiries", "Business Automation Review (£150 fixed price)"],
    ["business-automation", "admin-data", "Business Automation (from £500)"],
    ["ai-assistant", "customer-questions", "AI Website Assistant (from £395 to implement, then a managed service from £79 per month)"],
    ["ai-receptionist", "calls", "AI Receptionist (from £595 to implement, then a managed service from £99 per month)"],
    ["digital-concierge", "enquiries", "Digital Concierge (from £750)"],
    ["advanced-ai", "admin-data", "Advanced AI Integration (a tailored quotation)"],
    ["website-care", "business-care", "Website Care Plan (Essential Care £49 per month; Business Care £99 per month)"],
    ["systems-care", "systems-care", "Systems Maintenance (from £249 per month)"],
    ["web-application", "idea", "Web Application (from £4,000)"],
    ["mobile-app", "idea", "Android & iOS Mobile App (from £4,000)"],
    ["business-system", "idea", "Business Platform (from £6,200)"],
    ["complete-ecosystem", "idea", "Complete Digital Ecosystem (from £18,000)"],
    ["school-hr", "standard", "CatchZone School HR (from £1.75 per employee per month, billed annually (minimum £600 a year))"],
    ["voice", "contact-centre", "CatchZone Voice (a tailored quotation)"],
    ["consultation", "advice", "General Consultation"],
    ["not-sure", "not-sure", "Not Sure Yet"],
    ["web-platform", "idea", "Web Platform"],
  ];
  for (const [buildType, startingPoint, label] of cases) {
    fetchCalls = [];
    const res = await route.POST(req({ ...valid, buildType, startingPoint }));
    assert.equal(res.status, 200, buildType);
    const text = fetchCalls[0].body.text;
    assert.ok(text.includes(`1. What can we help with?: ${label}`), `${buildType}: ${text.split("\n")[4]}`);
  }
});

await test("step 2 is validated per service: an answer from another service's question is rejected", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  for (const [buildType, startingPoint] of [["essential-website", "idea"], ["school-hr", "calls"], ["ai-receptionist", "standard"], ["web-application", "no-website"]]) {
    const res = await route.POST(req({ ...valid, buildType, startingPoint }));
    assert.equal(res.status, 400, `${buildType}/${startingPoint}`);
  }
  assert.equal(fetchCalls.length, 0);
});

await test("budgets: new bands accepted and labelled; legacy bands from cached pages still accepted", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  for (const [budget, label] of [["under-500", "Under £500"], ["500-1k", "£500 – £1,000"], ["1k-3500", "£1,000 – £3,500"], ["3500-6500", "£3,500 – £6,500"], ["6500-15k", "£6,500 – £15,000"], ["15k-plus", "£15,000+"], ["monthly", "Monthly support"], ["not-sure", "Not Sure Yet"], ["10k-25k", "£10k – £25k"]]) {
    fetchCalls = [];
    assert.equal((await route.POST(req({ ...valid, budget }))).status, 200, budget);
    assert.ok(fetchCalls[0].body.text.includes(`4. Budget: ${label}`), budget);
  }
  assert.equal((await route.POST(req({ ...valid, budget: "a-million" }))).status, 400);
});

await test("optional step-2 detail: validated per service (URL, tools, staff count); unsafe values dropped", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const send = async (extra) => {
    fetchCalls = [];
    assert.equal((await route.POST(req({ ...valid, ...extra }))).status, 200);
    return fetchCalls[0].body.text;
  };
  let text = await send({ buildType: "website-health-check", startingPoint: "website-slow", detail: "https://example.co.uk/home" });
  assert.ok(text.includes("2. Current website address: https://example.co.uk/home"));
  text = await send({ buildType: "website-health-check", startingPoint: "website-slow", detail: "javascript:alert(1)" });
  assert.ok(!text.includes("javascript:"));
  text = await send({ buildType: "school-hr", startingPoint: "standard", detail: "85" });
  assert.ok(text.includes("2. Approximate number of staff: 85"));
  text = await send({ buildType: "school-hr", startingPoint: "standard", detail: "-3" });
  assert.ok(!text.includes("Approximate number of staff"));
  text = await send({ buildType: "business-automation", startingPoint: "enquiries", detail: "Gmail and Excel\r\nBcc: x@y.z" });
  assert.ok(text.includes("2. Tools you use today: Gmail and Excel Bcc: x@y.z"));
  text = await send({ buildType: "web-application", startingPoint: "idea", detail: "ignored for this service" });
  assert.ok(!text.includes("ignored for this service"));
});

await test("combination: an approved pair is included in subject and body; unapproved/mismatched pairs are dropped", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const website = { ...valid, buildType: "premium-website", startingPoint: "website-replace" };
  await route.POST(req({ ...website, combination: ["premium-website", "mobile-app"] }));
  let body = fetchCalls[0].body;
  assert.ok(body.subject.endsWith("— Bespoke Website + Android & iOS App"), body.subject);
  assert.ok(body.text.includes("Bespoke Website + Android & iOS App — combined build (From £7,200)"));
  for (const combination of [["premium-website", "complete-ecosystem"], ["mobile-app", "business-system"], ["x", "y", "z"], "premium-website,mobile-app"]) {
    fetchCalls = [];
    await route.POST(req({ ...website, combination }));
    body = fetchCalls[0].body;
    assert.ok(!/combined build/.test(body.text), JSON.stringify(combination));
    assert.ok(body.text.includes("Professional Bespoke Website (from £3,500)"));
  }
});

await test("non-JSON content type → 415; malformed JSON → 400; cross-site request → 403", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  assert.equal((await route.POST(req(valid, { "content-type": "text/plain" }))).status, 415);
  assert.equal((await route.POST(req("{not json"))).status, 400);
  assert.equal((await route.POST(req(valid, { "sec-fetch-site": "cross-site" }))).status, 403);
  assert.equal((await route.POST(req(valid, { origin: "https://evil.example" }))).status, 403);
  assert.equal(fetchCalls.length, 0);
});

await test("no RESEND_API_KEY → 503 unconfigured, no network call", async () => {
  setEnv({});
  const res = await route.POST(req(valid));
  assert.equal(res.status, 503);
  assert.equal((await res.json()).reason, "unconfigured");
  assert.equal(fetchCalls.length, 0);
});

await test("Resend rejection / network failure → 502 send_failed; the API key is never logged or returned", async () => {
  setEnv({ RESEND_API_KEY: "re_secret_should_not_leak" });
  fetchImpl = async () => new Response(JSON.stringify({ name: "validation_error", message: "bad from" }), { status: 422 });
  let res = await route.POST(req(valid));
  assert.equal(res.status, 502);
  const text = JSON.stringify(await res.json());
  fetchImpl = async () => {
    throw new TypeError("fetch failed");
  };
  res = await route.POST(req(valid));
  assert.equal(res.status, 502);
  assert.ok(!(text + logged.join(" ")).includes("re_secret_should_not_leak"));
});

await test("rate limit: sixth request from one IP within the window → 429", async () => {
  setEnv({ RESEND_API_KEY: "re_test_key" });
  resendOk();
  const fixed = { "x-forwarded-for": "203.0.113.9" };
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await route.POST(req(valid, fixed))).status);
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 429]);
  // a spoofed left-most XFF entry does not reset the limit
  assert.equal((await route.POST(req(valid, { "x-forwarded-for": "1.2.3.4, 203.0.113.9" }))).status, 429);
});

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
