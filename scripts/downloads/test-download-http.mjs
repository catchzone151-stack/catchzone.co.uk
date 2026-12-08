#!/usr/bin/env node
/**
 * Against a running built app, e.g.
 * node scripts/downloads/test-download-http.mjs http://127.0.0.1:3001
 * GET only; redirects are NOT followed, so stores/providers are not contacted.
 */
import assert from "node:assert/strict";
const base = process.argv[2];
if (!base || !/^https?:\/\//.test(base)) throw new Error("Pass the running app's base URL");
const apps = {
  islamquest: ["https://apps.apple.com/gb/app/islamquest/id6786728172", "https://play.google.com/store/apps/details?id=com.islamquest.app"],
  rawdah: ["https://apps.apple.com/gb/app/rawdah-islamic-period-tracker/id6816722339", "https://play.google.com/store/apps/details?id=com.catchzone.rawdahcycle"],
};
let passed = 0;
for (const [slug, [apple, google]] of Object.entries(apps)) {
  for (const [device, agent, expected] of [
    ["iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", apple],
    ["iPad", "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)", apple],
    ["Android", "Mozilla/5.0 (Linux; Android 15; Pixel 9)", google],
    ["Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", null],
    ["Mac / iPad desktop UA", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", null],
    ["unknown", "UnknownDevice/1.0", null],
    ["Googlebot Android", "Mozilla/5.0 (Linux; Android 6.0.1) Googlebot/2.1", null],
  ]) {
    const r = await fetch(`${base}/download/${slug}?next=https://example.com`, {
      redirect: "manual", headers: { "User-Agent": agent }, signal: AbortSignal.timeout(15000),
    });
    const body = await r.text();
    assert.match(r.headers.get("cache-control") || "", /no-store/i, `${slug} ${device}: no cache`);
    assert.match(r.headers.get("x-robots-tag") || "", /noindex/i);
    assert.equal(r.headers.get("set-cookie"), null);
    if (expected) {
      assert.equal(r.status, 307, `${slug} ${device}: temporary redirect`);
      assert.equal(r.headers.get("location"), expected);
    } else {
      assert.equal(r.status, 200, `${slug} ${device}: fallback`);
      assert.equal(r.headers.get("location"), null);
      assert.ok(body.includes(`href="${apple}"`) && body.includes(`href="${google}"`));
      assert.equal((body.match(/<h1\b/g) || []).length, 1);
      assert.equal((body.match(/<main\b/g) || []).length, 1);
      assert.match(body, /name="robots" content="noindex, follow"/);
    }
    passed++;
    console.log(`  ✓ /download/${slug}: ${device}`);
  }
}
const unknown = await fetch(`${base}/download/not-a-real-app`, { redirect: "manual" });
assert.equal(unknown.status, 404);
passed++;
console.log("  ✓ unknown download slug returns 404");
console.log(`\n${passed}/${passed} built-app HTTP routing checks passed`);
