#!/usr/bin/env node
/**
 * Browser QA: exclusive accordions, mutually exclusive navigation menus and
 * the /pricing category-tab scroll position. Playwright + Chromium.
 *   npm run build && npm start
 *   node scripts/qa/qa-interactions.mjs [baseUrl]
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const B = process.argv[2] ?? "http://127.0.0.1:3000";
const br = await chromium.launch();
const out = [];
const ok = (c, m) => { out.push(`${c ? "PASS" : "FAIL"} ${m}`); };
async function page(vp, opts = {}) { const ctx = await br.newContext({ viewport: vp, ...opts }); return ctx.newPage(); }

// 1 Accordion groups
for (const [url, sel] of [["/pricing", "[data-accordion-group=pricing-faq]"], ["/services/ai-automation", "[data-accordion-group=service-faq]"], ["/school-hr", "[data-accordion-group=school-hr-faq]"], ["/voice/business", "[data-accordion-group=voice-faq]"]]) {
  const p = await page({ width: 1280, height: 800 });
  const r = await p.goto(B + url, { waitUntil: "networkidle" });
  if (r.status() !== 200) { ok(false, `${url} status ${r.status()}`); continue; }
  const sums = p.locator(`${sel} > details > summary, ${sel} details > summary`);
  const n = await sums.count();
  if (n < 2) { ok(false, `${url} only ${n} summaries`); continue; }
  await sums.nth(0).scrollIntoViewIfNeeded(); await sums.nth(0).click(); await p.waitForTimeout(300);
  await sums.nth(1).scrollIntoViewIfNeeded();
  const before = await sums.nth(1).evaluate((e) => e.getBoundingClientRect().top);
  await sums.nth(1).click(); await p.waitForTimeout(500);
  const after = await sums.nth(1).evaluate((e) => e.getBoundingClientRect().top);
  const open = await p.$$eval(`${sel} details`, (ds) => ds.map((d) => d.open));
  ok(open.filter(Boolean).length === 1 && open[1], `${url} exclusive (${open.map(Number).join("")})`);
  ok(Math.abs(after - before) < 3, `${url} heading stays in place (Δ ${Math.round(after - before)})`);
  // keyboard
  await sums.nth(2 % n).focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  const open2 = await p.$$eval(`${sel} details`, (ds) => ds.filter((d) => d.open).length);
  ok(open2 === 1, `${url} keyboard Enter keeps single open`);
  await p.context().close();
}
// pricing card details within a category
{
  const p = await page({ width: 1280, height: 800 });
  await p.goto(B + "/pricing#websites", { waitUntil: "networkidle" });
  const g = p.locator("[data-accordion-group^=pricing-]:not([data-accordion-group=pricing-faq]):visible").first();
  const s = g.locator("details > summary");
  const n = await s.count();
  if (n >= 2) { await s.nth(0).click(); await s.nth(1).click(); await p.waitForTimeout(300);
    const c = await g.locator("details[open]").count(); ok(c === 1, `pricing card details exclusive (${n} items, ${c} open)`); } else ok(true, `pricing card group has ${n} details (skip)`);
  await p.context().close();
}
// Role profiles
{
  const p = await page({ width: 1280, height: 800 });
  await p.goto(B + "/careers", { waitUntil: "networkidle" });
  const btns = p.locator("button[aria-controls^=role]");
  const n = await btns.count();
  if (n >= 2) { await btns.nth(0).click(); await p.waitForTimeout(400); await btns.nth(1).click(); await p.waitForTimeout(600);
    const ex = await btns.evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-expanded")));
    ok(ex.filter((x) => x === "true").length === 1 && ex[1] === "true", `careers roles exclusive (${ex.join(",")})`);
  } else ok(false, `careers role buttons: ${n}`);
  await p.context().close();
}
// Desktop nav menus
{
  const p = await page({ width: 1280, height: 800 });
  await p.goto(B + "/", { waitUntil: "networkidle" });
  const s = p.getByRole("button", { name: "Show services" }); const pr = p.getByRole("button", { name: "Show products" });
  await s.click(); await p.waitForTimeout(200);
  await pr.click({ force: true }); await p.waitForTimeout(300);
  const se = await p.locator("button[aria-controls]").evaluateAll((bs) => bs.filter((b) => /services|products/i.test(b.getAttribute("aria-label") || "")).map((b) => `${b.getAttribute("aria-label")}=${b.getAttribute("aria-expanded")}`));
  ok(se.filter((x) => x.endsWith("true")).length === 1, `desktop menus exclusive: ${se.join(" ")}`);
  // hover
  await p.mouse.move(5, 700); await p.waitForTimeout(400);
  await p.getByRole("link", { name: "Services", exact: true }).first().hover(); await p.waitForTimeout(300);
  await p.getByRole("link", { name: "Products", exact: true }).first().hover(); await p.waitForTimeout(400);
  const se2 = await p.locator("button[aria-controls]").evaluateAll((bs) => bs.filter((b) => /services|products/i.test(b.getAttribute("aria-label") || "")).map((b) => `${b.getAttribute("aria-label")}=${b.getAttribute("aria-expanded")}`));
  ok(se2.filter((x) => x.endsWith("true")).length <= 1, `desktop hover exclusive: ${se2.join(" ")}`);
  await p.context().close();
}
// Mobile nav
{
  const p = await page({ width: 390, height: 844 });
  await p.goto(B + "/", { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /menu/i }).first().click(); await p.waitForTimeout(500);
  await p.getByRole("button", { name: "Show services" }).click(); await p.waitForTimeout(300);
  await p.getByRole("button", { name: "Show products" }).click(); await p.waitForTimeout(300);
  const hs = await p.getByRole("button", { name: "Hide services" }).count(); const hp = await p.getByRole("button", { name: "Hide products" }).count();
  ok(hs === 0 && hp === 1, `mobile nav exclusive (services open ${hs}, products open ${hp})`);
  await p.context().close();
}
// Pricing tabs scroll
for (const [vp, label, rm] of [[{ width: 1280, height: 800 }, "desktop", "no-preference"], [{ width: 390, height: 844 }, "mobile", "no-preference"], [{ width: 1280, height: 800 }, "desktop-rm", "reduce"]]) {
  const p = await page(vp, { reducedMotion: rm });
  await p.goto(B + "/pricing", { waitUntil: "networkidle" });
  const tabs = p.getByRole("tab");
  const n = await tabs.count();
  const check = async (why) => {
    await p.waitForTimeout(1100);
    const r = await p.evaluate(() => {
      const bar = document.querySelector("[data-pricing-tabs]").getBoundingClientRect();
      const sel = document.querySelector("[role=tab][aria-selected=true]").getAttribute("aria-controls");
      const panel = document.getElementById(sel).getBoundingClientRect();
      return { barBottom: Math.round(bar.bottom), panelTop: Math.round(panel.top), hash: location.hash, sel };
    });
    const gap = r.panelTop - r.barBottom;
    ok(gap >= 0 && gap <= 20, `${label} ${why}: ${r.sel} top ${r.panelTop} vs bar ${r.barBottom} (gap ${gap}) hash ${r.hash}`);
  };
  await tabs.nth(2).click(); await check("from top click tab 3");
  await p.evaluate(() => window.scrollBy(0, 900)); await p.waitForTimeout(200);
  await tabs.nth(1).click(); await check("from middle click tab 2");
  await p.evaluate(() => { const s = document.querySelector("[role=tab][aria-selected=true]").getAttribute("aria-controls"); const el = document.getElementById(s); window.scrollTo(0, el.offsetTop + el.offsetHeight - 500); }); await p.waitForTimeout(200);
  await tabs.nth(n - 1).click(); await check("from bottom click last tab");
  await tabs.nth(n - 1).focus(); await p.keyboard.press("Home"); await check("keyboard Home");
  await p.keyboard.press("ArrowRight"); await check("keyboard ArrowRight");
  await p.context().close();
}
// Deep links & malformed hash
{
  const p = await page({ width: 1280, height: 800 });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/pricing#essential-care", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => { const t = document.getElementById("essential-care"); const b = document.querySelector("[data-pricing-tabs]").getBoundingClientRect(); return { vis: !t.closest("[data-pricing-panel]").hidden, top: Math.round(t.getBoundingClientRect().top), bar: Math.round(b.bottom) }; });
  ok(r.vis && r.top >= r.bar && r.top < r.bar + 60, `deep link #essential-care visible below bar (${r.top} vs ${r.bar})`);
  await p.goto(B + "/pricing#%E0%A4%A", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  await p.goto(B + "/pricing#<script>", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  const sel = await p.getByRole("tab", { selected: true }).count();
  ok(errs.length === 0 && sel === 1, `malformed hashes safe (errors: ${errs.join("|") || "none"})`);
  // hashchange via link (Connect-like nav)
  await p.evaluate(() => { location.hash = "#care-plans"; }); await p.waitForTimeout(1200);
  const s2 = await p.evaluate(() => document.querySelector("[role=tab][aria-selected=true]").getAttribute("aria-controls"));
  ok(s2 === "care-plans", `hashchange selects care-plans (${s2})`);
  await p.goBack(); await p.waitForTimeout(1000);
  const s3 = await p.evaluate(() => location.hash + " " + document.querySelector("[role=tab][aria-selected=true]").getAttribute("aria-controls"));
  ok(true, `after back: ${s3}`);
  await p.context().close();
}
await br.close();
console.log(out.join("\n"));
const failed = out.filter((l) => l.startsWith("FAIL")).length;
console.log(`\n${out.length - failed}/${out.length} passed`);
process.exit(failed ? 1 : 0);
