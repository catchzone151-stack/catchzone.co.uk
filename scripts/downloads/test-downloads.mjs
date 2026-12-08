#!/usr/bin/env node
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const jiti = require("jiti")(import.meta.url, {
  alias: { "@": path.join(root, "src") }, interopDefault: true, cache: false,
});
const { downloadPlatform } = jiti(path.join(root, "src/lib/downloads/device.ts"));
const { downloadApp } = jiti(path.join(root, "src/data/downloads.ts"));
let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}
const cases = [
  ["iPhone", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148" }, "ios"],
  ["iPad", { userAgent: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)" }, "ios"],
  ["iPod", { userAgent: "Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0)" }, "ios"],
  ["Android phone", { userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/130.0 Mobile Safari/537.36" }, "android"],
  ["Android tablet", { userAgent: "Mozilla/5.0 (Linux; Android 14; SM-X710) Chrome/130.0 Safari/537.36" }, "android"],
  ["desktop-mode iPad", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Version/18.0 Safari/605.1.15", platform: "MacIntel", maxTouchPoints: 5 }, "ios"],
  ["Mac platform with touch", { platform: "MacIntel", maxTouchPoints: 5 }, "ios"],
  ["ordinary Mac", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)", platform: "MacIntel", maxTouchPoints: 0 }, null],
  ["Mac without touch hint on server", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)" }, null],
  ["Windows desktop", { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }, null],
  ["Windows touch laptop", { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", platform: "Win32", maxTouchPoints: 10 }, null],
  ["Linux", { userAgent: "Mozilla/5.0 (X11; Linux x86_64)" }, null],
  ["unknown", { userAgent: "Unknown device" }, null],
  ["empty hints", {}, null],
  ["Googlebot smartphone", { userAgent: "Mozilla/5.0 (Linux; Android 6.0.1) compatible; Googlebot/2.1" }, null],
  ["unsupported Windows Phone", { userAgent: "Mozilla/5.0 (Windows Phone 10.0; Android 4.2.1)" }, null],
  ["invalid touch hint", { platform: "MacIntel", maxTouchPoints: Infinity }, null],
];
for (const [name, hints, expected] of cases) test(name, () => assert.equal(downloadPlatform(hints), expected));
test("IslamQuest official IDs and case-study source", () => {
  const app = downloadApp("islamquest");
  assert.equal(app.appStoreUrl, "https://apps.apple.com/gb/app/islamquest/id6786728172");
  assert.equal(app.playStoreUrl, "https://play.google.com/store/apps/details?id=com.islamquest.app");
  assert.equal(app.caseStudyUrl, "/work/islamquest");
});
test("Rawdah verified package and official Apple ID", () => {
  const app = downloadApp("rawdah");
  assert.equal(app.appStoreUrl, "https://apps.apple.com/gb/app/rawdah-islamic-period-tracker/id6816722339");
  assert.equal(app.playStoreUrl, "https://play.google.com/store/apps/details?id=com.catchzone.rawdahcycle");
  assert.equal(app.caseStudyUrl, "/work/rawdah-cycle");
});
for (const slug of ["missing", "rawdah-cycle", "__proto__", "https://example.com", ""]) {
  test(`reject unknown slug ${JSON.stringify(slug)}`, () => assert.equal(downloadApp(slug), null));
}
console.log(`\n${passed}/${passed} download unit tests passed`);

// Exercise the actual hydration effect without a browser, network or timers.
const React = require("react");
const originalEffect = React.useEffect;
const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
try {
  React.useEffect = (effect) => effect();
  const { DeviceRedirect } = jiti(path.join(root, "src/components/downloads/DeviceRedirect.ts"));
  for (const [name, hints, expected] of [
    ["iPadOS desktop mode hydration", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", platform: "MacIntel", maxTouchPoints: 5 }, "apple"],
    ["Mac desktop hydration", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)", platform: "MacIntel", maxTouchPoints: 0 }, null],
    ["Android hydration", { userAgent: "Mozilla/5.0 (Linux; Android 15)", platform: "Linux arm", maxTouchPoints: 5 }, "google"],
  ]) {
    test(name, () => {
      const calls = [];
      Object.defineProperty(globalThis, "navigator", { value: hints, configurable: true });
      Object.defineProperty(globalThis, "window", {
        value: { location: { replace: (url) => calls.push(url) } }, configurable: true,
      });
      assert.equal(DeviceRedirect({ appStoreUrl: "apple", playStoreUrl: "google" }), null);
      assert.deepEqual(calls, expected ? [expected] : []);
    });
  }
} finally {
  React.useEffect = originalEffect;
  if (originalNavigator) Object.defineProperty(globalThis, "navigator", originalNavigator);
  else delete globalThis.navigator;
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
  else delete globalThis.window;
}
console.log(`\n${passed}/${passed} total download unit/component tests passed`);
