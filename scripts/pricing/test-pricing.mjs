#!/usr/bin/env node
/**
 * Tests for the central commercial catalogue (src/data/pricing.ts), the
 * shared School HR licence calculation (src/lib/schoolHrPricing.ts) and the
 * Start a Project option lists. Pure data — no network, no email.
 * Run with: npm run test:pricing
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
const jiti = require("jiti")(import.meta.url, { alias: { "@": path.join(root, "src") }, interopDefault: true, cache: false });
const pricing = jiti(path.join(root, "src/data/pricing.ts"));
const hr = jiti(path.join(root, "src/lib/schoolHrPricing.ts"));
const config = jiti(path.join(root, "src/data/project-config.ts"));
const nav = jiti(path.join(root, "src/data/navigation.ts"));

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push(true);
    console.log(`  ✓ ${name}`);
  } catch (e) {
    results.push(false);
    console.log(`  ✗ ${name}\n    ${e?.stack?.split("\n").slice(0, 3).join("\n    ")}`);
  }
}

console.log("\nCommercial catalogue");

test("every approved 2027 price is exactly as signed off", () => {
  const expected = {
    "website-health-check": { kind: "fixed", amount: 150 },
    "website-improvement": { kind: "fixed", amount: 350 },
    "essential-website": { kind: "from", amount: 750 },
    "premium-website": { kind: "from", amount: 3500 },
    "automation-review": { kind: "fixed", amount: 150 },
    "ai-assistant": { kind: "setup-monthly", setup: 395, monthly: 79 },
    "business-automation": { kind: "from", amount: 500 },
    "ai-receptionist": { kind: "setup-monthly", setup: 595, monthly: 99 },
    "digital-concierge": { kind: "from", amount: 750 },
    "advanced-ai": { kind: "tailored" },
    "web-application": { kind: "from", amount: 4000 },
    "mobile-app": { kind: "from", amount: 4000 },
    "business-system": { kind: "from", amount: 6200 },
    "complete-ecosystem": { kind: "from", amount: 18000 },
    "essential-care": { kind: "monthly", amount: 49 },
    "business-care": { kind: "monthly", amount: 99 },
    "systems-care": { kind: "from-monthly", amount: 249 },
    "school-hr": { kind: "per-employee", perEmployeeMonthly: 1.75, minimumAnnual: 600 },
    voice: { kind: "tailored" },
  };
  assert.deepEqual(Object.fromEntries(pricing.offers.map((o) => [o.id, o.price])), expected);
  assert.equal(new Set(pricing.offers.map((o) => o.id)).size, pricing.offers.length, "offer ids are unique");
  assert.equal(new Set(pricing.offers.map((o) => o.anchor)).size, pricing.offers.length, "pricing anchors are unique");
});

test("names match the approved catalogue", () => {
  const names = Object.fromEntries(pricing.offers.map((o) => [o.id, o.name]));
  assert.equal(names["website-health-check"], "Website Health Check");
  assert.equal(names["website-improvement"], "Website Improvement Package");
  assert.equal(names["essential-website"], "Essential Business Website");
  assert.equal(names["premium-website"], "Professional Bespoke Website");
  assert.equal(names["automation-review"], "Business Automation Review");
  assert.equal(names["ai-assistant"], "AI Website Assistant");
  assert.equal(names["ai-receptionist"], "AI Receptionist");
  assert.equal(names["digital-concierge"], "Custom Digital Concierge");
  assert.equal(names["advanced-ai"], "Advanced AI Integrations");
  assert.equal(names["business-system"], "Business Platform & Dashboard");
  assert.equal(names["essential-care"], "Essential Care");
  assert.equal(names["business-care"], "Business Care");
  assert.equal(names["systems-care"], "Systems Care");
});

test("Better Together combinations are preserved exactly", () => {
  assert.deepEqual(
    pricing.combinations.map((c) => [c.services.join("+"), c.from, Boolean(c.popular)]),
    [
      ["premium-website+web-application", 7200, true],
      ["premium-website+mobile-app", 7200, true],
      ["premium-website+business-system", 9300, true],
      ["web-application+mobile-app", 7600, false],
      ["web-application+business-system", 9700, false],
      ["mobile-app+business-system", 9700, false],
    ],
  );
  assert.equal(pricing.findCombination(["mobile-app", "premium-website"]).from, 7200);
  assert.equal(pricing.findCombination(["premium-website", "complete-ecosystem"]), undefined);
});

test("price formatting distinguishes fixed, starting, monthly, implementation + monthly, per-employee and tailored", () => {
  const f = (id) => [pricing.formatPrice(pricing.offerById(id).price), pricing.priceQualifier(pricing.offerById(id).price)];
  assert.deepEqual(f("website-health-check"), ["£150", "Fixed price"]);
  assert.deepEqual(f("essential-website"), ["From £750", "Starting price"]);
  assert.deepEqual(f("essential-care"), ["£49 / month", "Per month"]);
  assert.deepEqual(f("systems-care"), ["From £249 / month", "Starting monthly price"]);
  assert.deepEqual(f("ai-assistant"), ["From £395", "Implementation, then managed service from £79 / month"]);
  assert.deepEqual(f("ai-receptionist"), ["From £595", "Implementation, then managed service from £99 / month"]);
  assert.deepEqual(f("school-hr"), ["From £1.75", "Per employee / month, billed annually · minimum £600 a year"]);
  assert.deepEqual(f("voice"), ["Tailored quotation", "Scoped and quoted individually"]);
  assert.equal(pricing.formatGBP(62.5), "£62.50");
  assert.equal(pricing.formatGBP(18000), "£18,000");
});

test("categories are in the approved pricing order and every offer belongs to one", () => {
  assert.deepEqual(pricing.categories.map((c) => c.shortName), ["AI & Automation", "Websites", "Products", "Care Plans", "Software Engineering"]);
  for (const o of pricing.offers) assert.ok(pricing.categories.some((c) => c.id === o.category), o.id);
});

test("payment terms follow the approved schedule", () => {
  const pay = Object.fromEntries(pricing.offers.map((o) => [o.id, o.payment]));
  for (const id of ["website-health-check", "website-improvement", "automation-review"]) assert.equal(pay[id], "upfront", id);
  for (const id of ["essential-website", "business-automation"]) assert.equal(pay[id], "two-stage", id);
  for (const id of ["premium-website", "web-application", "mobile-app", "business-system", "complete-ecosystem"]) assert.equal(pay[id], "three-stage", id);
  for (const id of ["essential-care", "business-care", "systems-care"]) assert.equal(pay[id], "monthly", id);
  assert.equal(pay["school-hr"], "annual");
  assert.equal(pricing.paymentTerms["three-stage"].label, "50% to begin · 30% at an agreed milestone · 20% on completion");
});

test("every offer's enquiry target is a real Start a Project option (or the product's own form)", () => {
  const ids = new Set(config.serviceOptions.map((o) => o.id));
  for (const o of pricing.offers) {
    assert.ok(ids.has(o.enquiryService), `${o.id} → ${o.enquiryService}`);
    const href = pricing.offerEnquiryHref(o);
    if (o.id === "school-hr") assert.equal(href, "/school-hr#school-hr-calculator");
    else if (o.id === "voice") assert.equal(href, "/voice/business?intent=quote#voice-contact");
    else {
      const url = new URL(href, "https://catchzone.co.uk");
      assert.equal(url.pathname, "/start-a-project");
      const svc = url.searchParams.get("service");
      assert.ok(ids.has(svc), href);
      const plan = url.searchParams.get("plan");
      if (plan) assert.ok(config.stepTwoFor(svc).options.some((x) => x.id === plan), href);
    }
  }
});

test("every offer page and navigation link points to a route that exists", () => {
  const routeExists = (href) => {
    const p = href.split("#")[0].split("?")[0];
    const dir = path.join(root, "src/app", p === "/" ? "" : p);
    return fs.existsSync(path.join(dir, "page.tsx"));
  };
  for (const o of pricing.offers) assert.ok(routeExists(o.page), `${o.id}: ${o.page}`);
  for (const c of pricing.categories) assert.ok(routeExists(c.page), `${c.id}: ${c.page}`);
  for (const item of nav.servicesMenu) {
    assert.ok(routeExists(item.href), item.href);
    for (const child of item.children ?? []) assert.ok(routeExists(child.href), child.href);
  }
  for (const col of nav.footerColumns) for (const l of col.links) assert.ok(routeExists(l.href), l.href);
});

test("start a project: approved service list, budgets, and step 2 defined for every service", () => {
  assert.deepEqual(config.serviceOptions.map((o) => o.label), [
    "Website Health Check",
    "Website Improvements",
    "Essential Business Website",
    "Professional Bespoke Website",
    "Business Automation Review",
    "Business Automation",
    "AI Website Assistant",
    "AI Receptionist",
    "Digital Concierge",
    "Advanced AI Integration",
    "Website Care Plan",
    "Systems Maintenance",
    "Web Application",
    "Android & iOS Mobile App",
    "Business Platform",
    "Complete Digital Ecosystem",
    "CatchZone School HR",
    "CatchZone Voice",
    "General Consultation",
    "Not Sure Yet",
  ]);
  assert.deepEqual(config.budgetOptions.map((o) => o.label), [
    "Under £500",
    "£500 – £1,000",
    "£1,000 – £3,500",
    "£3,500 – £6,500",
    "£6,500 – £15,000",
    "£15,000+",
    "Monthly support",
    "Not Sure Yet",
  ]);
  for (const o of config.serviceOptions) assert.ok(config.stepTwoFor(o.id).options.length >= 3, o.id);
  // every grouped heading shows at least one service, and every service is in a group
  const grouped = config.serviceGroups.flatMap((g) => config.serviceOptions.filter((o) => g.groups.includes(o.group)));
  assert.equal(grouped.length, config.serviceOptions.length);
});

test("VAT: one owner-confirmed statement (not VAT-registered); nothing ever says '+ VAT' or 'excluding VAT'", () => {
  assert.equal(pricing.VAT_STATEMENT, "CatchZone Ltd is not currently VAT-registered. No VAT is charged.");
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(path.join(root, "src")).filter((f) => /\.(tsx?|json)$/.test(f))) {
    const t = fs.readFileSync(f, "utf8");
    assert.ok(!/\+\s*VAT|excl(uding|\.)?\s*VAT|ex\.?\s*VAT|plus VAT|inc(luding|\.)?\s*VAT|20%\s*VAT/i.test(t), path.relative(root, f));
  }
  for (const page of ["src/app/pricing/page.tsx", "src/app/school-hr/overview/page.tsx", "src/app/voice/overview/page.tsx", "src/components/school-hr/SchoolHrCalculator.tsx", "src/components/forms/ProjectConfigurator.tsx"]) {
    assert.ok(fs.readFileSync(path.join(root, page), "utf8").includes("VAT_STATEMENT"), `${page} shows the VAT statement`);
  }
});

test("public copy rules: cheapest/price-match/countdown wording, guarantees or unlimited promises", () => {
  const text = JSON.stringify(pricing.offers) + JSON.stringify(pricing.pricingFaqs) + JSON.stringify(pricing.careTerms) + JSON.stringify(pricing.projectTerms) + JSON.stringify(pricing.categories);
  assert.ok(!/\bVAT\b/.test(text), "VAT appears only via VAT_STATEMENT, never beside individual prices");
  assert.ok(!/cheapest|lowest price|price[- ]match|countdown|limited time|coupon|% off|discount/i.test(text));
  assert.ok(!/loveholidays/i.test(text));
  for (const m of text.matchAll(/[^.!?"]*\bunlimited\b[^.!?"]*/gi)) assert.ok(/not unlimited|nothing is unlimited|no unlimited|not unlimited/i.test(m[0]) || /\bnot\b/i.test(m[0]), m[0]);
  for (const m of text.matchAll(/[^.!?"]*\bguarantee[sd]?\b[^.!?"]*/gi)) assert.ok(/can’t|not|no /i.test(m[0]), m[0]);
});

console.log("\nSchool HR licence calculation");

test("acceptance figures (annual licence)", () => {
  const annual = (plan, n) => hr.schoolHrQuote(plan, n).annual;
  assert.equal(annual("essentials", 20), 600);
  assert.equal(annual("standard", 20), 750);
  assert.equal(annual("essentials", 80), 1680);
  assert.equal(annual("standard", 80), 2064);
  assert.equal(annual("essentials", 100), 2100);
  assert.equal(annual("standard", 100), 2580);
});

test("acceptance figures (first year = annual + onboarding from £350)", () => {
  assert.equal(hr.schoolHrQuote("essentials", 80).firstYear, 2030);
  assert.equal(hr.schoolHrQuote("standard", 80).firstYear, 2414);
  assert.equal(hr.SCHOOL_HR_ONBOARDING_FROM, 350);
});

test("monthly equivalent, minimum flag and threshold", () => {
  assert.equal(hr.schoolHrQuote("standard", 20).monthlyEquivalent, 62.5);
  assert.equal(hr.schoolHrQuote("standard", 80).monthlyEquivalent, 172);
  assert.equal(hr.schoolHrQuote("essentials", 28).minimumApplies, true);
  assert.equal(hr.schoolHrQuote("essentials", 29).minimumApplies, false);
  assert.equal(hr.schoolHrQuote("essentials", 29).annual, 609);
  assert.equal(hr.minimumThreshold("essentials"), 29);
  assert.equal(hr.minimumThreshold("standard"), 30);
  assert.deepEqual(hr.compareSchoolHrPlans(80).map((q) => q.annual), [1680, 2064]);
});

test("every whole headcount from 1 to 5,000 obeys max(minimum, n × rate × 12) exactly", () => {
  for (let n = 1; n <= hr.SCHOOL_HR_MAX_STAFF; n++) {
    assert.equal(hr.annualLicence("essentials", n), Math.max(60000, n * 175 * 12) / 100);
    assert.equal(hr.annualLicence("standard", n), Math.max(75000, n * 215 * 12) / 100);
  }
});

test("headcount input: invalid, zero, negative, decimal and very large values are rejected with a reason", () => {
  const r = (v) => hr.parseHeadcount(v);
  assert.deepEqual(r("80"), { ok: true, value: 80 });
  assert.deepEqual(r(" 1,200 "), { ok: true, value: 1200 });
  assert.deepEqual(r(85), { ok: true, value: 85 });
  assert.equal(r("").reason, "empty");
  assert.equal(r(undefined).reason, "empty");
  assert.equal(r("eighty").reason, "not-a-number");
  assert.equal(r("12abc").reason, "not-a-number");
  assert.equal(r("0").reason, "zero");
  assert.equal(r("-4").reason, "negative");
  assert.equal(r("80.5").reason, "decimal");
  assert.equal(r("5001").reason, "too-large");
  assert.equal(r("1e308").reason, "too-large");
  assert.equal(r(Infinity).reason, "not-a-number");
  for (const reason of Object.keys(hr.HEADCOUNT_MESSAGES)) assert.ok(hr.HEADCOUNT_MESSAGES[reason].length > 10);
});

test("the trust wording is exactly as approved", () => {
  assert.equal(
    hr.SCHOOL_HR_TAILORED_NOTE,
    "Competitive pricing for individual schools and academy trusts. Tailored introductory, switching and multi-school arrangements are available. Speak to us about your existing requirements and licence costs.",
  );
});


console.log("\nInteraction rules");

await test("related collapsibles are exclusive accordion groups (FAQs, pricing details, School HR packages)", () => {
  const groups = {
    "src/app/pricing/page.tsx": ["pricing-faq", "`pricing-${category.id}`"],
    "src/components/services/CommercialServicePage.tsx": ["service-faq", "service-pricing"],
    "src/app/school-hr/page.tsx": ["school-hr-faq"],
    "src/components/school-hr/SchoolHrPricing.tsx": ["school-hr-packages"],
    "src/app/voice/business/page.tsx": ["voice-faq"],
    "src/components/pricing/OfferStrip.tsx": ["offer-strip"],
    "src/app/services/web/page.tsx": ["web-pricing"],
  };
  for (const [f, names] of Object.entries(groups)) {
    const t = fs.readFileSync(path.join(root, f), "utf8");
    for (const n of names) assert.ok(t.includes(`<AccordionGroup name=${n.startsWith("`") ? `{${n}}` : `"${n}"`}`), `${f}: ${n}`);
  }
  const careers = fs.readFileSync(path.join(root, "src/components/careers/RoleProfiles.tsx"), "utf8");
  assert.match(careers, /useState<string \| null>/, "role profiles hold a single open id");
  const mobile = fs.readFileSync(path.join(root, "src/components/navigation/MobileNav.tsx"), "utf8");
  assert.match(mobile, /if \(!servicesOpen\) setProductsOpen\(false\)/);
  assert.match(mobile, /if \(!productsOpen\) setServicesOpen\(false\)/);
  const menu = fs.readFileSync(path.join(root, "src/components/navigation/NavMenu.tsx"), "utf8");
  assert.match(menu, /cz-navmenu-open/);
});

await test("pricing deep-link hashes are parsed safely", () => {
  const { readHash } = jiti(path.join(root, "src/lib/pricingHash.ts"));
  assert.equal(readHash("#care-plans"), "care-plans");
  assert.equal(readHash("essential-care"), "essential-care");
  assert.equal(readHash("#%E0%A4%A"), null);
  assert.equal(readHash("#<script>"), null);
  assert.equal(readHash("#%3Cscript%3E"), null);
  assert.equal(readHash("#"), null);
  assert.equal(readHash("#" + "a".repeat(61)), null);
  assert.equal(readHash("#Care-Plans"), null);
});

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
