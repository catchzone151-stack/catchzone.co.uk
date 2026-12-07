#!/usr/bin/env node
/**
 * Browser QA for the homepage cinematic (Playwright + Chromium, not a project dependency).
 *   npm run build && npm start   # in another terminal
 *   node scripts/site/qa-cinematic.mjs [baseUrl] [screenshotDir]
 *
 * Playwright's fake clock drives requestAnimationFrame, so the 18 s sequence is
 * checked at exact playback times even with software WebGL (which renders far
 * below real time). Nothing here measures GPU performance.
 *
 * - the hero is exactly one viewport and the page never moves by itself;
 * - headline + calls to action are usable at first paint, before WebGL is ready;
 * - IDEA → DESIGN → BUILD → SHIP captions appear on schedule, then the final
 *   hold keeps SHIP + its link + the primary calls to action (no restart);
 * - the visitor can scroll at any moment (no scroll hijack);
 * - Pause stops all rendering (idle motion too), Play resumes, Replay restarts;
 * - a theme switch mid-play does not restart the sequence;
 * - off screen or in a hidden tab, nothing renders and playback holds its place;
 * - the final hold renders at a reduced rate;
 * - no hidden caption link or button is ever a focus target;
 * - returning through client-side navigation resumes instead of replaying;
 * - reduced motion / no WebGL / WebGL failure fall back to the static journey;
 * - compact controls on phones; no horizontal overflow; no page errors.
 */
import { createRequire } from "node:module";
import fs from "node:fs/promises";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = (process.argv[2] ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const SHOTS = process.argv[3] ?? null;
const passes = [];
const findings = [];
const check = (c, m) => (c ? passes.push(m) : findings.push(m));

const GL_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const IGNORED_CONSOLE = [/GL Driver Message/, /KHR_parallel_shader_compile/, /GPU stall due to ReadPixels/, /Automatic fallback to software WebGL/];

/**
 * Counts the hero scene's WebGL draw calls and rendered frames (frames that
 * issued at least one draw). Other sections have WebGL scenes of their own, so
 * only contexts whose canvas sits inside #hero count.
 */
function instrumentWebGL() {
  const s = (window.__gl = { draws: 0, frames: 0, pending: 0 });
  const hero = new WeakMap();
  const inHero = (gl) => {
    let v = hero.get(gl);
    if (v === undefined) {
      v = !!gl.canvas?.closest?.("#hero");
      if (gl.canvas?.isConnected) hero.set(gl, v);
    }
    return v;
  };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    for (const m of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const orig = C.prototype[m];
      if (!orig) continue;
      C.prototype[m] = function (...a) {
        if (inHero(this)) {
          s.draws += 1;
          s.pending += 1;
        }
        return orig.apply(this, a);
      };
    }
  }
  const tick = () => {
    if (s.pending > 0) s.frames += 1;
    s.pending = 0;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function open(browser, { viewport = { width: 1280, height: 800 }, theme = "dark", mobile = false, reducedMotion, init, expectedConsole = [] } = {}) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: reducedMotion ?? "no-preference",
  });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem("cz-theme", t);
    } catch {}
  }, theme);
  await ctx.addInitScript(instrumentWebGL);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (![...IGNORED_CONSOLE, ...expectedConsole].some((re) => re.test(text))) errors.push(`console: ${text}`);
  });
  await page.clock.install();
  return { ctx, page, errors };
}

async function load(page, url = `${BASE}/`) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  // install() lets fake time flow; pause it so only explicit steps advance the page.
  for (let attempt = 0; ; attempt += 1) {
    const now = await page.evaluate(() => Date.now());
    try {
      await page.clock.pauseAt(now + 250 * (attempt + 1));
      return;
    } catch (e) {
      // the page's clock moved past the target before the call landed
      if (attempt > 5) throw e;
    }
  }
}

/** Steps the fake clock until the hero reports one of `statuses` (scene textures loaded, shaders compiled). */
async function untilStatus(page, statuses) {
  for (let i = 0; i < 2500; i += 1) {
    if (statuses.includes(await page.getAttribute("#hero", "data-journey"))) return true;
    await page.clock.runFor(16);
    await page.waitForTimeout(12);
  }
  return false;
}
const untilPlaying = (page) => untilStatus(page, ["playing"]);

const advance = (page, seconds) => page.clock.runFor(Math.round(seconds * 1000));

const snapshot = (page) =>
  page.evaluate(() => {
    const eff = (el) => {
      let o = 1;
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity);
      return o;
    };
    const hero = document.getElementById("hero");
    const h1 = hero?.querySelector("h1");
    const heroCta = hero?.querySelector("h1 ~ div [inert], h1 ~ div a[href='/start-a-project']");
    const actions = hero?.querySelector("[data-journey-actions]");
    return {
      status: hero?.getAttribute("data-journey") ?? null,
      scrollY: Math.round(window.scrollY),
      heroHeight: Math.round(hero?.getBoundingClientRect().height ?? 0),
      vh: window.innerHeight,
      h1Opacity: h1 ? +eff(h1).toFixed(2) : 0,
      heroCtaInert: !!heroCta?.closest("[inert]"),
      shown: [...document.querySelectorAll("[data-journey-stage]")]
        .filter((el) => el.getAttribute("data-shown") === "true")
        .map((el) => el.getAttribute("data-journey-stage")),
      actionsInert: actions ? actions.hasAttribute("inert") : null,
      actionsOpacity: actions ? +eff(actions).toFixed(2) : null,
      theme: document.documentElement.getAttribute("data-theme"),
      canvas: !!hero?.querySelector("canvas"),
      gl: { ...window.__gl },
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });

/** Tabs through the page and reports every focus target inside the hero that is not clearly visible. */
async function hiddenFocusTargets(page, presses = 24) {
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  const bad = [];
  const seen = [];
  for (let i = 0; i < presses; i += 1) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || !el.closest("#hero")) return null;
      let o = 1;
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity);
      const r = el.getBoundingClientRect();
      return {
        label: (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 40),
        opacity: +o.toFixed(2),
        onScreen: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight,
      };
    });
    if (!info) continue;
    seen.push(info.label);
    if (info.opacity < 0.5 || !info.onScreen) bad.push(info);
  }
  // Tabbing on scrolls the page past the hero; come back for the next checks.
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForTimeout(300);
  return { bad, seen };
}

async function shot(page, name) {
  if (!SHOTS) return;
  await fs.mkdir(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

const browser = await chromium.launch({ args: GL_ARGS });

/* ---------------- desktop: the full sequence ---------------- */
{
  const { ctx, page, errors } = await open(browser);
  await load(page);
  await page.waitForTimeout(250);
  const first = await snapshot(page);
  check(first.heroHeight === first.vh, `hero is one viewport (${first.heroHeight}px of ${first.vh}px)`);
  check(first.h1Opacity > 0.95 && !first.heroCtaInert, "headline and calls to action are usable at first paint");
  await shot(page, "desktop-00-first-paint");

  const ready = await untilPlaying(page);
  check(ready, "the scene becomes ready and playback starts");

  const schedule = [
    [2.0, [], "opening: headline holds while the light draws the orbit"],
    [5.0, ["idea"], "IDEA caption at ~5 s"],
    [8.0, ["design"], "DESIGN caption at ~8 s"],
    [12.0, ["build"], "BUILD caption at ~12 s"],
    [16.0, ["ship"], "SHIP caption at ~16 s"],
  ];
  let t = 0;
  const scrolls = new Set();
  for (const [at, expected, label] of schedule) {
    await advance(page, at - t);
    t = at;
    const s = await snapshot(page);
    scrolls.add(s.scrollY);
    check(JSON.stringify(s.shown) === JSON.stringify(expected), `${label} (shown: ${JSON.stringify(s.shown)})`);
    if (at === 2.0) check(s.h1Opacity > 0.95 && !s.heroCtaInert, "headline still fully visible at 2 s");
    if (at === 5.0) check(s.h1Opacity < 0.05 && s.heroCtaInert, "the headline has handed over by IDEA (its links leave the tab order)");
    await shot(page, `desktop-t${String(at).padStart(2, "0")}`);
  }
  await advance(page, 18.6 - t);
  t = 18.6;
  let s = await snapshot(page);
  scrolls.add(s.scrollY);
  check(s.status === "complete", `sequence completes by ~18 s (status ${s.status})`);
  check(
    JSON.stringify(s.shown) === JSON.stringify(["ship"]) && s.actionsInert === false && s.actionsOpacity > 0.95,
    "final hold keeps the SHIP caption, its link and the primary calls to action",
  );
  check([...scrolls].every((y) => y === 0), `the page never scrolled by itself (scrollY seen: ${[...scrolls].join(", ")})`);
  await shot(page, "desktop-final");

  // Idle rendering rate in the hold (fake 60 Hz display).
  let a = (await snapshot(page)).gl;
  await advance(page, 2);
  let b = (await snapshot(page)).gl;
  const holdFps = (b.frames - a.frames) / 2;
  check(holdFps > 20 && holdFps < 40, `final hold renders at a reduced rate (~${holdFps.toFixed(0)} frames/s of a 60 Hz display)`);
  await advance(page, 6);
  s = await snapshot(page);
  check(s.status === "complete" && s.shown.includes("ship") && s.h1Opacity < 0.05, "no restart / auto-return after the hold");

  // Pause stops rendering entirely, idle motion included.
  await page.click("button[data-journey-control='toggle']:visible");
  await advance(page, 0.2);
  check((await snapshot(page)).status === "paused", "Pause control pauses");
  a = (await snapshot(page)).gl;
  await advance(page, 2);
  b = (await snapshot(page)).gl;
  check(b.draws === a.draws, `nothing renders while paused (${b.draws - a.draws} draw calls in 2 s)`);
  await page.click("button[data-journey-control='toggle']:visible");
  a = (await snapshot(page)).gl;
  await advance(page, 1);
  b = (await snapshot(page)).gl;
  check((await snapshot(page)).status === "complete" && b.frames > a.frames, "Play resumes the idle hold");

  // Focus: at the hold, only visible things can take focus.
  const focusHold = await hiddenFocusTargets(page);
  check(focusHold.bad.length === 0, `final hold: no hidden focus targets (focused: ${focusHold.seen.join(" | ")})`);

  // Replay restarts from the opening.
  await page.click("button[data-journey-control='replay']:visible");
  await advance(page, 1.2);
  s = await snapshot(page);
  check(
    s.status === "playing" && s.h1Opacity > 0.95 && !s.heroCtaInert && s.shown.length === 0 && s.actionsInert === true,
    "Replay returns to the opening (headline + calls to action back, final actions inert)",
  );

  // Scrolling is never blocked, and playback holds its place off screen.
  await advance(page, 4.0);
  const before = await snapshot(page);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 900);
  await advance(page, 0.5);
  await page.waitForTimeout(300);
  const scrolled = await snapshot(page);
  check(scrolled.scrollY > 300, `the visitor can scroll during playback (scrollY ${scrolled.scrollY})`);
  await page.evaluate(() => window.scrollTo({ top: window.innerHeight * 2, behavior: "instant" }));
  await page.waitForTimeout(400);
  await advance(page, 0.2);
  a = (await snapshot(page)).gl;
  await advance(page, 3);
  b = (await snapshot(page)).gl;
  check(b.draws === a.draws, `nothing renders while the hero is off screen (${b.draws - a.draws} draw calls in 3 s)`);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(400);
  await advance(page, 0.1);
  const back = await snapshot(page);
  check(
    before.shown.length === 1 && JSON.stringify(back.shown) === JSON.stringify(before.shown) && back.h1Opacity < 0.05,
    `returning to the hero resumes where it was, not from the start (before ${JSON.stringify(before.shown)}, after ${JSON.stringify(back.shown)})`,
  );

  // Hidden tab: nothing renders.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(200);
  await advance(page, 0.2);
  a = (await snapshot(page)).gl;
  await advance(page, 2);
  b = (await snapshot(page)).gl;
  check(b.draws === a.draws, `nothing renders in a hidden tab (${b.draws - a.draws} draw calls in 2 s)`);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(200);

  // Theme switch mid-play must not restart the sequence.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await advance(page, 3.0);
  const pre = await snapshot(page);
  await page.click("button[role='switch'][aria-label='Light mode']:visible");
  await page.waitForTimeout(300);
  await advance(page, 1.0);
  const post = await snapshot(page);
  check(post.theme !== pre.theme, `theme switched mid-play (${pre.theme} → ${post.theme})`);
  check(
    post.status === "playing" && post.h1Opacity < 0.05 && post.shown.length <= 1 && !(post.shown[0] === "idea" && pre.shown[0] !== "idea"),
    `theme switch does not restart playback (before ${JSON.stringify(pre.shown)}, after ${JSON.stringify(post.shown)})`,
  );
  await shot(page, "desktop-theme-switched-mid-play");

  // Focus mid-sequence: hidden captions' links and the faded-out hero actions are not focus targets.
  const focusMid = await hiddenFocusTargets(page);
  check(focusMid.bad.length === 0, `mid-sequence: no hidden focus targets (focused: ${focusMid.seen.join(" | ")})`);

  // Client-side navigation away and back resumes (no forced replay).
  await advance(page, 14);
  const done = await snapshot(page);
  check(done.status === "complete", `the sequence completes again after a replay (status ${done.status})`);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.click("header a[href='/work']");
  await page.waitForURL(/\/work$/, { timeout: 20000 });
  await advance(page, 0.5);
  await page.goBack();
  await page.waitForSelector("#hero", { timeout: 20000 });
  // Coming back, the scene loads again and resumes on the finished hold.
  await untilStatus(page, ["playing", "complete"]);
  await advance(page, 0.3);
  const returned = await snapshot(page);
  check(
    done.status === "complete" && returned.status === "complete" && returned.shown.includes("ship") && returned.h1Opacity < 0.05,
    `client-side navigation back to the homepage resumes the finished state (status ${returned.status}, shown ${JSON.stringify(returned.shown)})`,
  );

  check(!first.overflowX, "no horizontal overflow (desktop)");
  check(errors.length === 0, `no page errors (desktop)${errors.length ? `: ${errors.slice(0, 3).join(" / ")}` : ""}`);
  await ctx.close();
}

/* ---------------- phone: compact controls ---------------- */
{
  const { ctx, page, errors } = await open(browser, { viewport: { width: 390, height: 844 }, mobile: true });
  await load(page);
  check(await untilPlaying(page), "phone: playback starts");
  await advance(page, 1);
  const s = await snapshot(page);
  check(s.heroHeight === s.vh && s.h1Opacity > 0.95, "phone: one-viewport hero with the headline visible");
  const toggle = page.locator("button[data-journey-control='toggle']:visible");
  check((await toggle.count()) === 1, "phone: one compact Pause control is visible");
  const box = await toggle.first().boundingBox();
  check(!!box && box.width >= 40 && box.height >= 40, `phone: control has a 40px+ touch target (${box ? `${box.width}×${box.height}` : "none"})`);
  await toggle.first().tap();
  await advance(page, 0.2);
  check((await snapshot(page)).status === "paused", "phone: tapping Pause pauses");
  await shot(page, "phone-paused");
  await toggle.first().tap();
  await advance(page, 15);
  const s2 = await snapshot(page);
  check(s2.shown.includes("ship") || s2.shown.includes("build"), `phone: captions follow the sequence (shown ${JSON.stringify(s2.shown)})`);
  check(!s2.overflowX, "no horizontal overflow (phone)");
  check(errors.length === 0, `no page errors (phone)${errors.length ? `: ${errors.slice(0, 3).join(" / ")}` : ""}`);
  await shot(page, "phone-late");
  await ctx.close();
}

/* ---------------- fallbacks ---------------- */
async function fallback(label, options) {
  const { ctx, page, errors } = await open(browser, options);
  await load(page);
  for (let i = 0; i < 40; i += 1) {
    await page.clock.runFor(50);
    await page.waitForTimeout(25);
  }
  const s = await snapshot(page);
  const stages = await page.locator("main h2").allTextContents();
  check(
    !s.canvas && s.h1Opacity > 0.95 && stages.some((h) => /rough idea/i.test(h)) && stages.some((h) => /ships/i.test(h)),
    `${label}: static journey with headline and all four stages (no blank stage)`,
  );
  check(errors.length === 0, `no page errors (${label})${errors.length ? `: ${errors.slice(0, 3).join(" / ")}` : ""}`);
  await shot(page, `fallback-${label.replace(/\W+/g, "-")}`);
  await ctx.close();
}
await fallback("reduced motion", { reducedMotion: "reduce" });
await fallback("no WebGL", {
  init: () => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (/webgl/i.test(String(type))) return null;
      return orig.call(this, type, ...rest);
    };
  },
});
await fallback("WebGL fails at start-up", {
  // three.js reports the failed context itself; anything uncaught is still an error.
  expectedConsole: [/^THREE\.WebGLRenderer: Error creating WebGL context\.$/],
  init: () => {
    // Detection succeeds, but the scene's own context cannot be created.
    const orig = HTMLCanvasElement.prototype.getContext;
    let probes = 0;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (/webgl/i.test(String(type)) && this.isConnected) return null;
      if (/webgl/i.test(String(type))) probes += 1;
      return orig.call(this, type, ...rest);
    };
    window.__probes = () => probes;
  },
});

await browser.close();

console.log(`\nCinematic QA — ${passes.length} passed, ${findings.length} failed\n`);
for (const p of passes) console.log(`  ✓ ${p}`);
for (const f of findings) console.log(`  ✗ ${f}`);
process.exit(findings.length ? 1 : 0);
