#!/usr/bin/env node
/**
 * Browser QA: CatchZone Connect — welcome and four views, restaurant journey,
 * enquiry context carried into the staged form, review (VAT statement),
 * mocked delivery (no email is sent), honest fallback, duplicate-click
 * protection, expanded/compact, keyboard views, navigation minimises,
 * scrolled-up readers not pulled down, reduced motion. Playwright + Chromium.
 *   npm run build && npm start
 *   node scripts/connect/qa-browser.mjs [baseUrl] [screenshotDir]
 */
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const base = process.argv[2] ?? "http://127.0.0.1:3000";
const out = process.argv[3] ?? null;
if (out) fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const res = [];
const ok = (c, m) => res.push(`${c ? "PASS" : "FAIL"} ${m}`);
const errs = [];
async function page(opts, theme = "dark") {
  const ctx = await b.newContext(opts);
  if (theme === "light") await ctx.addInitScript(() => { try { localStorage.setItem("cz-theme", "light"); } catch {} });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errs.push(String(e)));
  p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); });
  return p;
}
const openConnect = async (p) => { await p.getByRole("button", { name: /Explore with CatchZone Connect/ }).click(); await p.waitForSelector("#connect-panel"); await p.waitForTimeout(500); };
const send = async (p, text) => { await p.fill("#cz-message", text); await p.keyboard.press("Enter"); await p.waitForTimeout(500); };

// 1 Desktop dark: welcome, discover, restaurant journey, quote form stages, mocked success.
{
  const p = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await openConnect(p);
  const welcome = await p.locator('[data-cz-view="discover"]').innerText();
  ok(welcome.includes("Welcome to CatchZone Connect. What would you like to achieve for your business?"), "welcome text");
  for (const l of ["AI & Automation", "Websites & Improvements", "School HR", "Voice", "Maintenance & Support", "Apps & Business Systems", "Explore Pricing", "View Our Work", "Request a Quote", "Speak to CatchZone"]) ok(welcome.includes(l), `discover option ${l}`);
  ok((await p.getByRole("tab").evaluateAll((ts) => ts.map((t) => t.getAttribute("aria-label")))).join("|") === "Discover|Compare & Calculate|Arrange|Conversation", "four views");
  ok(await p.evaluate(() => document.activeElement?.closest('[data-cz-view="discover"]') !== null), "focus lands in Discover");
  if (out) await p.screenshot({ path: `${out}/01-desktop-compact-discover.png` });
  await p.getByRole("button", { name: "Websites & Improvements" }).click(); await p.waitForTimeout(400);
  ok(await p.getByRole("tab", { name: /Conversation/ }).getAttribute("aria-selected") === "true", "choosing an option opens Conversation");
  await send(p, "I run a restaurant and need a website.");
  const q = await p.locator("[data-cz-latest]").innerText();
  ok(q.includes("What would you like customers to do on your website?"), "restaurant question");
  for (const l of ["View menus and opening hours", "Reserve tables", "Order online", "Find you and get in touch", "Something more bespoke"]) ok(q.includes(l), `option ${l}`);
  await p.locator("[data-cz-latest]").getByText("View menus and opening hours").click();
  await p.locator("[data-cz-latest]").getByText("Reserve tables").click();
  await p.locator("[data-cz-latest]").getByRole("button", { name: "Continue" }).click(); await p.waitForTimeout(600);
  const card = await p.locator("[data-cz-latest] article").first().innerText();
  ok(/Essential Business Website/.test(card) && /from £750/.test(card) && /Why it fits/.test(card) && /booking service link or supported embed/i.test(card), "Essential card £750 with booking link/embed");
  const acts = await p.locator("[data-cz-latest] [role=group]").innerText();
  ok(acts.includes("Compare with a bespoke website (from £3,500)") && acts.includes("Explore relevant work") && acts.includes("Automate bookings and enquiries"), "next steps: compare £3,500, work, automation");
  if (out) await p.screenshot({ path: `${out}/02-desktop-restaurant-card.png` });
  // details expander
  await p.locator("[data-cz-latest] article summary").first().click(); await p.waitForTimeout(200);
  ok(await p.locator("[data-cz-latest] article details").first().evaluate((d) => d.open), "card details expand");
  // Compare then general quote → must not be general
  await p.locator("[data-cz-latest] [role=group]").getByRole("button", { name: /Compare with a bespoke website/ }).click(); await p.waitForTimeout(500);
  let body = null;
  await p.route("**/api/connect/enquiry", async (r) => { body = r.request().postDataJSON(); await r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }); });
  await p.locator("[data-cz-latest] [role=group]").getByRole("button", { name: "Request a quotation" }).click(); await p.waitForTimeout(500);
  const topicLabel = await p.$eval("#cz-lead-topic", (s) => s.options[s.selectedIndex].text);
  ok(topicLabel === "Essential Business Website", `form service preselected: ${topicLabel}`);
  ok((await p.inputValue("#cz-lead-businessType")) === "Restaurant", "business type carried");
  const chips = await p.locator("[data-cz-lead] fieldset").first().innerText();
  ok(/Menus/.test(chips) && /Online bookings/.test(chips), `needs carried: ${chips.replace(/\n/g, " ")}`);
  ok(await p.evaluate(() => document.activeElement?.id === "cz-lead-topic"), "focus on first field of the form");
  if (out) await p.screenshot({ path: `${out}/03-desktop-form-step1.png` });
  await p.selectOption("#cz-lead-budget", "500-1k");
  await p.getByRole("button", { name: "Continue" }).click(); await p.waitForTimeout(300);
  await p.getByRole("button", { name: "Review enquiry" }).click(); await p.waitForTimeout(300);
  ok((await p.locator("#cz-lead-name-error").count()) === 1, "contact stage requires name");
  await p.fill("#cz-lead-name", "Test Person"); await p.fill("#cz-lead-email", "test@example.org");
  await p.getByRole("button", { name: "Review enquiry" }).click(); await p.waitForTimeout(300);
  const review = await p.locator("[data-cz-lead]").innerText();
  ok(review.includes("Essential Business Website") && review.includes("Restaurant") && review.includes("£500 – £1,000") && review.includes("CatchZone Ltd is not currently VAT-registered. No VAT is charged."), "review shows exact context + VAT statement");
  if (out) await p.screenshot({ path: `${out}/04-desktop-review.png` });
  await p.getByRole("button", { name: "Confirm and send" }).click(); await p.waitForTimeout(700);
  ok(body && body.topic === "essential-website" && body.businessType === "Restaurant" && body.features.includes("bookings") && body.budget === "500-1k", `payload: ${JSON.stringify(body && { topic: body.topic, businessType: body.businessType, features: body.features, budget: body.budget })}`);
  const done = await p.locator("[data-cz-latest]").innerText();
  ok(/enquiry about Essential Business Website has been sent/.test(done), "success names the service");
  // failure path: honest fallback
  await p.unroute("**/api/connect/enquiry");
  await p.route("**/api/connect/enquiry", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"ok":false,"reason":"unconfigured"}' }));
  await p.locator("[data-cz-latest] [role=group]").getByRole("button", { name: "Explore something else" }).click(); await p.waitForTimeout(300);
  await p.getByRole("tab", { name: /Arrange/ }).click(); await p.waitForTimeout(200);
  if (out) await p.screenshot({ path: `${out}/05-desktop-arrange.png` });
  await p.getByRole("button", { name: /Request a call back/ }).click(); await p.waitForTimeout(300);
  await p.getByRole("button", { name: "Continue" }).click();
  await p.fill("#cz-lead-name", "Test"); await p.fill("#cz-lead-email", "t@example.org");
  await p.getByRole("button", { name: "Review enquiry" }).click();
  let clicks = 0; p.on("request", (r) => { if (r.url().includes("/api/connect/enquiry")) clicks++; });
  await p.getByRole("button", { name: "Confirm and send" }).dblclick(); await p.waitForTimeout(700);
  ok(clicks === 1, `double click sends once (${clicks})`);
  const alert = await p.locator("[data-cz-lead] [role=alert]").innerText();
  ok(/nothing has been sent/i.test(alert) && /info@catchzone.co.uk/.test(alert), "honest fallback when not configured");
  // expanded
  await p.getByRole("button", { name: "Expand CatchZone Connect" }).click(); await p.waitForTimeout(400);
  const box = await p.locator("#connect-panel").boundingBox();
  ok(box.width > 900, `expanded width ${Math.round(box.width)}`);
  await p.getByRole("tab", { name: /Discover/ }).click(); await p.waitForTimeout(200);
  if (out) await p.screenshot({ path: `${out}/06-desktop-expanded-discover.png` });
  await p.getByRole("tab", { name: /Compare/ }).click(); await p.waitForTimeout(300);
  if (out) await p.screenshot({ path: `${out}/07-desktop-expanded-compare.png` });
  await p.getByRole("button", { name: "Restore CatchZone Connect to compact size" }).click(); await p.waitForTimeout(300);
  ok((await p.locator("#connect-panel").boundingBox()).width < 420, "restore to compact");
  // keyboard tabs
  await p.getByRole("tab", { name: /Compare/ }).focus(); await p.keyboard.press("ArrowRight");
  ok(await p.getByRole("tab", { name: /Arrange/ }).getAttribute("aria-selected") === "true", "arrow keys switch views");
  // nav minimises
  await p.getByRole("tab", { name: /Arrange/ }).click();
  await p.getByRole("button", { name: /Start a Project form/ }).click(); await p.waitForTimeout(900);
  ok(!(await p.locator("#connect-panel").isVisible()) && p.url().endsWith("/start-a-project"), "navigation minimises Connect");
  await p.context().close();
}

// 2 Scroll behaviour: scrolled-up reader is not pulled down; Jump to latest
{
  const p = await page({ viewport: { width: 1280, height: 760 } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await openConnect(p);
  for (const m of ["I run a takeaway and keep missing calls when we're busy.", "What's the difference between an AI receptionist and CatchZone Voice?", "Can you maintain the website after you've built it?"]) await send(p, m);
  const log = p.locator('[data-cz-view="conversation"]');
  await log.evaluate((el) => { el.scrollTop = 0; el.dispatchEvent(new Event("scroll")); }); await p.waitForTimeout(200);
  await send(p, "I am a driving instructor and can't answer my phone during lessons.");
  const top = await log.evaluate((el) => el.scrollTop);
  ok(top < 40, `scrolled-up reader stays put (scrollTop ${top})`);
  const jump = p.getByRole("button", { name: /Jump to latest/ });
  ok(await jump.isVisible(), "Jump to latest shown");
  if (out) await p.screenshot({ path: `${out}/08-jump-to-latest.png` });
  await jump.click(); await p.waitForTimeout(1600);
  const latestTop = await p.evaluate(() => { const l = document.querySelector('[data-cz-view="conversation"]'); const e = l.querySelector("[data-cz-latest]"); return e.getBoundingClientRect().top - l.getBoundingClientRect().top; });
  const atEnd = await log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight < 2);
  ok(latestTop >= 0 && (latestTop < 40 || atEnd), `jump brings latest into view (${Math.round(latestTop)}, at end ${atEnd})`);
  const card = await p.locator("[data-cz-latest] article").first().innerText();
  ok(/AI Receptionist/.test(card), "driving instructor → AI Receptionist");
  // composer never overlaps the log
  const overlap = await p.evaluate(() => { const l = document.querySelector('[data-cz-view="conversation"]').getBoundingClientRect(); const f = document.querySelector("#cz-message").closest("form").getBoundingClientRect(); return l.bottom - f.top; });
  ok(overlap <= 1, `log ends above composer (${overlap})`);
  await p.context().close();
}

// 3 Mobile + light theme
for (const [name, dev, theme] of [["mobile-dark", devices["iPhone 13"], "dark"], ["mobile-light", devices["iPhone 13"], "light"], ["desktop-light", { viewport: { width: 1440, height: 900 } }, "light"]]) {
  const p = await page({ ...dev }, theme);
  await p.goto(base + "/pricing", { waitUntil: "networkidle" });
  await openConnect(p);
  if (out) await p.screenshot({ path: `${out}/10-${name}-discover.png` });
  await send(p, "I need an app and a website for my gym");
  await p.waitForTimeout(300);
  if (out) await p.screenshot({ path: `${out}/11-${name}-cards.png` });
  if (name.startsWith("mobile")) {
    await p.getByRole("button", { name: "Expand CatchZone Connect" }).click(); await p.waitForTimeout(300);
    const box = await p.locator("#connect-panel").boundingBox();
    const vh = await p.evaluate(() => window.innerHeight);
    ok(box.height > vh - 40, `${name} expanded sheet height ${Math.round(box.height)} of ${vh}`);
    const sw = await p.evaluate(() => document.querySelector("#connect-panel").scrollWidth - document.querySelector("#connect-panel").clientWidth);
    ok(sw <= 0, `${name} no horizontal overflow`);
    if (out) await p.screenshot({ path: `${out}/12-${name}-expanded.png` });
  }
  await p.context().close();
}
// 4 reduced motion: no ring animation
{
  const p = await page({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  const anim = await p.evaluate(() => [...document.querySelectorAll(".cz-core .cz-spin-orbit, .cz-core .cz-spin-mid, .cz-core .cz-spin")].map((e) => getComputedStyle(e).animationName));
  ok(anim.length > 0 && anim.every((a) => a === "none"), `reduced motion stops rings (${anim.join(",")})`);
  await p.context().close();
}
{
  const p = await page({ viewport: { width: 1280, height: 800 } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  const anim = await p.evaluate(() => [...document.querySelectorAll(".cz-launcher .cz-core .cz-spin-orbit, .cz-launcher .cz-core .cz-spin-mid, .cz-launcher .cz-core .cz-spin, .cz-launcher .cz-core .cz-spin-rev")].map((e) => getComputedStyle(e).animationDuration));
  ok(new Set(anim).size >= 4, `four rings, independent speeds (${anim.join(",")})`);
  await p.context().close();
}
await b.close();
// The deliberate 503 (not configured) mock logs one resource error; anything else is a failure.
const unexpected = errs.filter((e) => !/status of 503/.test(e));
ok(unexpected.length === 0, `no unexpected console errors${unexpected.length ? ": " + unexpected.join(" | ") : ""}`);
console.log(res.join("\n"));
const failed = res.filter((r) => r.startsWith("FAIL")).length;
console.log(`${res.length - failed}/${res.length} passed`);
process.exit(failed ? 1 : 0);
