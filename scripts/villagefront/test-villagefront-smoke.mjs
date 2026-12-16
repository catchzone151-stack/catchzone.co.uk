#!/usr/bin/env node
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const port = Number(process.env.VILLAGEFRONT_SMOKE_PORT ?? 4387);
const base = `http://localhost:${port}`;
const nextBin = path.join(root, "node_modules/next/dist/bin/next");
const childEnv = { ...process.env, PORT: String(port), VOICE_DEMO_ENABLED: "false" };
for (const name of [
  "RESEND_API_KEY",
  "RESEND_FROM_EMAIL",
  "VILLAGEFRONT_APPLE_TEAM_ID",
  "VILLAGEFRONT_APPLE_BUNDLE_ID",
  "VILLAGEFRONT_ANDROID_SHA256",
  "VILLAGEFRONT_ANDROID_PACKAGE_NAME",
  "VILLAGEFRONT_ANDROID_PATHS_VERIFIED",
]) delete childEnv[name];

const server = spawn(process.execPath, [nextBin, "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  cwd: root,
  env: childEnv,
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
server.stdout.on("data", (chunk) => { output += chunk.toString(); });
server.stderr.on("data", (chunk) => { output += chunk.toString(); });

async function get(pathname, options = {}) {
  return fetch(`${base}${pathname}`, { redirect: "manual", ...options });
}
function assertPrivateHeaders(response) {
  assert.match(response.headers.get("cache-control") ?? "", /private.*no-store.*max-age=0/i);
  assert.match(response.headers.get("referrer-policy") ?? "", /^no-referrer$/i);
  assert.match(response.headers.get("x-robots-tag") ?? "", /noindex.*nofollow.*noarchive/i);
  assert.match(response.headers.get("x-frame-options") ?? "", /^DENY$/i);
  assert.match(response.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/i);
}
function assertNoSyntheticRecoveryValues(value, values) {
  const text = String(value);
  for (const secret of values) assert.ok(!text.includes(secret), "synthetic recovery value leaked into response");
}
async function waitReady() {
  const until = Date.now() + 45_000;
  while (Date.now() < until) {
    if (server.exitCode !== null) throw new Error(`Next server exited early:\n${output}`);
    try {
      const response = await get("/");
      if (response.status === 200) return;
    } catch {
      // Server still starting.
    }
    await delay(300);
  }
  throw new Error(`Next server did not become ready:\n${output}`);
}

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

try {
  await waitReady();
  console.log("\nVillageFront production-build HTTP smoke tests");

  const publicRoutes = [
    "/work/villagefront",
    "/villagefront/maple",
    "/apps/villagefront/privacy",
    "/apps/villagefront/terms",
    "/apps/villagefront/support",
    "/apps/villagefront/data-deletion",
    "/apps/villagefront/pricing",
  ];
  const pageBodies = new Map();
  for (const route of publicRoutes) {
    await test(`${route} returns indexable HTML, canonical and VillageFront Open Graph image`, async () => {
      const response = await get(route);
      assert.equal(response.status, 200);
      const html = await response.text();
      pageBodies.set(route, html);
      assert.match(html, /<h1\b/i);
      assert.ok(html.includes(`https://catchzone.co.uk${route}`), "canonical/OG should resolve to the route");
      assert.ok(html.includes("https://catchzone.co.uk/villagefront/assets/share.jpg"), "expected VillageFront social image");
      assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex/i);
      assert.doesNotMatch(html, /<meta[^>]+name=["']robots["'][^>]+noindex/i);
    });
  }

  await test("product overview includes SoftwareApplication and BreadcrumbList JSON-LD without ratings or offers", async () => {
    const html = pageBodies.get("/work/villagefront");
    assert.ok(html);
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
    assert.ok(scripts.some((item) => item["@type"] === "SoftwareApplication"));
    assert.ok(scripts.some((item) => item["@type"] === "BreadcrumbList"));
    const software = scripts.find((item) => item["@type"] === "SoftwareApplication");
    assert.equal(software.aggregateRating, undefined);
    assert.equal(software.offers, undefined);
    for (const marker of ["Today", "Fictional example", "Android and iPhone launch is in preparation", "confirms every suggestion"]) {
      assert.ok(html.toLowerCase().includes(marker.toLowerCase()), `missing product marker: ${marker}`);
    }
  });

  await test("/apps/villagefront permanently redirects to the overview", async () => {
    const response = await get("/apps/villagefront");
    assert.equal(response.status, 308);
    assert.equal(new URL(response.headers.get("location"), base).pathname, "/work/villagefront");
  });
  await test("/apps/villagefront/moving-from-maple permanently redirects to Maple campaign", async () => {
    const response = await get("/apps/villagefront/moving-from-maple");
    assert.equal(response.status, 308);
    assert.equal(new URL(response.headers.get("location"), base).pathname, "/villagefront/maple");
  });
  await test("sitemap contains public pages once with stable 2026-12-16 dates and excludes private URLs", async () => {
    const response = await get("/sitemap.xml");
    assert.equal(response.status, 200);
    const xml = await response.text();
    for (const route of publicRoutes) assert.ok(xml.includes(`https://catchzone.co.uk${route}`), `missing sitemap route ${route}`);
    assert.equal((xml.match(/https:\/\/catchzone\.co\.uk\/work\/villagefront/g) ?? []).length, 1);
    assert.match(xml, /<lastmod>2026-12-16<\/lastmod>/);
    assert.doesNotMatch(xml, /\/apps\/villagefront\/invite|\/apps\/villagefront\/recover|\/villagefront\/job/);
  });
  await test("robots allows public pages and disallows private invite/recovery endpoints", async () => {
    const response = await get("/robots.txt");
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.match(text, /Allow: \//);
    assert.match(text, /Disallow: \/apps\/villagefront\/invite/);
    assert.match(text, /Disallow: \/apps\/villagefront\/recover/);
    assert.doesNotMatch(text, /Disallow: \/apps\/$/);
  });

  for (const pathname of ["/.well-known/assetlinks.json", "/.well-known/apple-app-site-association"]) {
    await test(`${pathname} is direct HTTP 200 JSON and empty while unconfigured`, async () => {
      const response = await get(pathname);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") ?? "", /application\/json/);
      assert.match(response.headers.get("cache-control") ?? "", /no-store/i);
      assert.deepEqual(await response.json(), pathname.includes("assetlinks")
        ? []
        : { applinks: { apps: [], details: [] } });
    });
  }

  const privatePaths = [
    "/villagefront/job",
    "/villagefront/job/index.html",
    "/apps/villagefront/invite",
    `/apps/villagefront/invite/${"a".repeat(64)}`,
  ];
  for (const pathname of privatePaths) {
    await test(`${pathname.split("?")[0]} has private no-store, no-referrer and frame-deny headers`, async () => {
      const response = await get(pathname);
      assert.equal(response.status, 200);
      assertPrivateHeaders(response);
      const html = await response.text();
      assert.doesNotMatch(html, /access_token|refresh_token|synthetic-access-token|synthetic-refresh-token|villagefront:\/\//i);
      const sensitiveLinks = [...html.matchAll(/\b(?:href|src)=["']([^"']+)/gi)]
        .map((match) => match[1])
        .filter((value) => /access_token|refresh_token|villagefront:\/\//i.test(value));
      assert.deepEqual(sensitiveLinks, []);
    });
  }
  const syntheticRecoveryValues = [
    "VF_ACCESS_REGRESSION_4c72d1f8a93e",
    "VF_REFRESH_REGRESSION_9b36e2a1c75d",
    "VF_UNRELATED_QUERY_REGRESSION_6a18d9f0",
  ];
  const recoveryAccess = syntheticRecoveryValues[0];
  const recoveryRefresh = syntheticRecoveryValues[1];
  const unrelatedQuery = syntheticRecoveryValues[2];
  await test("recovery query redirects to the exact clean same-origin path with private headers", async () => {
    const response = await get(
      `/apps/villagefront/recover?access_token=${recoveryAccess}&refresh_token=${recoveryRefresh}&campaign=${unrelatedQuery}`,
    );
    assert.equal(response.status, 307);
    assertPrivateHeaders(response);
    const location = response.headers.get("location");
    assert.ok(location);
    const target = new URL(location, base);
    assert.equal(target.origin, base);
    assert.equal(target.pathname, "/apps/villagefront/recover");
    assert.equal(target.search, "");
    assert.equal(target.hash, "");
    assertNoSyntheticRecoveryValues(location, syntheticRecoveryValues);
    assertNoSyntheticRecoveryValues([...response.headers].flat().join("\n"), syntheticRecoveryValues);
    assertNoSyntheticRecoveryValues(await response.text(), syntheticRecoveryValues);

    const finalResponse = await get(target.pathname);
    assert.equal(finalResponse.status, 200);
    assertPrivateHeaders(finalResponse);
    assert.equal(new URL(finalResponse.url).pathname, "/apps/villagefront/recover");
    assert.equal(new URL(finalResponse.url).search, "");
    const html = await finalResponse.text();
    assertNoSyntheticRecoveryValues(html, syntheticRecoveryValues);
    assertNoSyntheticRecoveryValues([...finalResponse.headers].flat().join("\n"), syntheticRecoveryValues);
    assert.doesNotMatch(html, /access_token|refresh_token|villagefront:\/\//i);
    assert.match(html, /request a new recovery email/i);
    assert.match(html, /href="\/apps\/villagefront\/support"/i);
  });
  await test("unrelated recovery query parameters are removed without rendering", async () => {
    const response = await get(`/apps/villagefront/recover?campaign=${unrelatedQuery}&theme=dark`);
    assert.equal(response.status, 307);
    assertPrivateHeaders(response);
    const location = response.headers.get("location");
    assert.ok(location);
    const target = new URL(location, base);
    assert.equal(target.pathname, "/apps/villagefront/recover");
    assert.equal(target.search, "");
    assertNoSyntheticRecoveryValues(location, syntheticRecoveryValues);
    assertNoSyntheticRecoveryValues([...response.headers].flat().join("\n"), syntheticRecoveryValues);
    assertNoSyntheticRecoveryValues(await response.text(), syntheticRecoveryValues);
  });
  await test("job helper keeps the secret in the fragment, safely decodes malformed input and loads no third-party scripts", async () => {
    const [htmlResponse, jsResponse] = await Promise.all([
      get("/villagefront/job"),
      get("/villagefront/assets/job.js"),
    ]);
    assert.equal(htmlResponse.status, 200);
    assert.equal(jsResponse.status, 200);
    const html = await htmlResponse.text();
    const script = await jsResponse.text();
    assert.match(script, /location\.hash/);
    assert.match(script, /try\s*\{\s*token\s*=\s*decodeURIComponent/);
    const scripts = [...html.matchAll(/<script[^>]+src=["']([^"']+)/gi)].map((match) => match[1]);
    assert.ok(scripts.length > 0);
    assert.ok(scripts.every((src) => src.startsWith("/")), "only same-origin scripts may be loaded");
  });

  for (const route of [
    "/",
    "/work",
    "/pricing",
    "/services/ai-automation",
    "/school-hr",
    "/voice",
    "/privacy",
    "/lumi/privacy",
  ]) {
    await test(`existing CatchZone route ${route} remains HTTP 200`, async () => {
      const response = await get(route);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") ?? "", /text\/html/);
    });
  }

  console.log(`\n${passed} production-build HTTP smoke checks passed`);
} finally {
  server.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => server.once("exit", resolve)),
    delay(5000),
  ]);
  if (server.exitCode === null) server.kill("SIGKILL");
}
