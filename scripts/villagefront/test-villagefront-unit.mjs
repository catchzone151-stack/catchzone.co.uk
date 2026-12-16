#!/usr/bin/env node
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
const jiti = require("jiti")(import.meta.url, {
  alias: { "@": path.join(root, "src") },
  interopDefault: true,
  cache: false,
});

const association = jiti(path.join(root, "src/lib/villagefront/associations.ts"));
const waitlist = jiti(path.join(root, "src/app/api/villagefront/waitlist/route.ts"));
const associationRoutes = {
  android: jiti(path.join(root, "src/app/.well-known/assetlinks.json/route.ts")),
  apple: jiti(path.join(root, "src/app/.well-known/apple-app-site-association/route.ts")),
};

let passed = 0;
const cases = [];
function test(name, fn) {
  cases.push({ name, fn });
}
async function run() {
  for (const { name, fn } of cases) {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  }
  console.log(`\n${passed}/${cases.length} VillageFront unit tests passed`);
}

function sha(byte) {
  return Array.from({ length: 32 }, () => byte).join(":");
}

const validSha = `A1:${Array.from({ length: 30 }, (_, i) => (i + 2).toString(16).padStart(2, "0").toUpperCase()).join(":")}:FF`;

test("Apple Team ID validator rejects missing, placeholder, lowercase and malformed values", () => {
  assert.equal(association.normalizeAppleTeamId(undefined), null);
  assert.equal(association.normalizeAppleTeamId("TEAM_ID_PLACEHOLDER"), null);
  assert.equal(association.normalizeAppleTeamId("abc1234567"), null);
  assert.equal(association.normalizeAppleTeamId("ABC-123456"), null);
  assert.equal(association.normalizeAppleTeamId("ABCD1234567"), null);
});
test("Apple Team ID validator accepts exactly ten uppercase letters or digits", () => {
  assert.equal(association.normalizeAppleTeamId("ABCD123456"), "ABCD123456");
});
test("Android SHA-256 validator accepts uppercase 32-byte colon-delimited fingerprints", () => {
  assert.match(validSha, /^(?:[A-F0-9]{2}:){31}[A-F0-9]{2}$/);
  assert.deepEqual(association.parseAndroidSha256(validSha), [validSha]);
  assert.deepEqual(association.parseAndroidSha256(sha("aa")), []);
});
test("Android SHA-256 validator deduplicates valid comma-separated fingerprints", () => {
  assert.deepEqual(association.parseAndroidSha256(`${validSha}, ${validSha}`), [validSha]);
});
test("Android SHA-256 validator fails closed when any comma-separated entry is invalid", () => {
  assert.deepEqual(association.parseAndroidSha256(`${validSha},not-a-fingerprint`), []);
  assert.deepEqual(association.parseAndroidSha256(`${validSha},`), []);
  assert.deepEqual(association.parseAndroidSha256(validSha.toLowerCase()), []);
});
test("association builders return empty documents with missing or unverified inputs", () => {
  assert.deepEqual(association.appleAssociationFromEnv({}), { applinks: { apps: [], details: [] } });
  assert.deepEqual(
    association.appleAssociationFromEnv({ VILLAGEFRONT_APPLE_TEAM_ID: "TEAM_ID_PLACEHOLDER", VILLAGEFRONT_APPLE_BUNDLE_ID: "co.catchzone.villagefront" }),
    { applinks: { apps: [], details: [] } },
  );
  assert.deepEqual(
    association.androidAssociationFromEnv({ VILLAGEFRONT_ANDROID_SHA256: validSha }),
    [],
  );
});
test("valid Apple association contains only invite and recovery paths", () => {
  const result = association.appleAssociationFromEnv({
    VILLAGEFRONT_APPLE_TEAM_ID: "ABCD123456",
    VILLAGEFRONT_APPLE_BUNDLE_ID: "co.catchzone.villagefront",
  });
  assert.deepEqual(result.applinks.details[0].paths, [
    "/apps/villagefront/invite/*",
    "/apps/villagefront/recover",
  ]);
});
test("Android association stays empty until package and path verification are supplied", () => {
  assert.deepEqual(
    association.androidAssociationFromEnv({
      VILLAGEFRONT_ANDROID_SHA256: validSha,
      VILLAGEFRONT_ANDROID_PACKAGE_NAME: "co.catchzone.villagefront",
    }),
    [],
  );
  const result = association.androidAssociationFromEnv({
    VILLAGEFRONT_ANDROID_SHA256: `${validSha},${validSha}`,
    VILLAGEFRONT_ANDROID_PACKAGE_NAME: "co.catchzone.villagefront",
    VILLAGEFRONT_ANDROID_PATHS_VERIFIED: "true",
  });
  assert.equal(result.length, 1);
  assert.deepEqual(result[0].target.sha256_cert_fingerprints, [validSha]);
});

for (const [name, handler, expected] of [
  ["Android", associationRoutes.android.GET, []],
  ["Apple", associationRoutes.apple.GET, { applinks: { apps: [], details: [] } }],
]) {
  test(`${name} association route returns direct HTTP 200 JSON when unconfigured`, async () => {
    const envNames = [
      "VILLAGEFRONT_APPLE_TEAM_ID",
      "VILLAGEFRONT_APPLE_BUNDLE_ID",
      "VILLAGEFRONT_ANDROID_SHA256",
      "VILLAGEFRONT_ANDROID_PACKAGE_NAME",
      "VILLAGEFRONT_ANDROID_PATHS_VERIFIED",
    ];
    const previous = Object.fromEntries(envNames.map((key) => [key, process.env[key]]));
    try {
      for (const key of envNames) delete process.env[key];
      const response = handler();
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") ?? "", /application\/json/);
      assert.deepEqual(await response.json(), expected);
    } finally {
      for (const key of envNames) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
    }
  });
}

const initialEnv = {
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
  FORM_ALLOWED_ORIGINS: process.env.FORM_ALLOWED_ORIGINS,
};
function clearMailEnv() {
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_FROM_EMAIL;
  delete process.env.FORM_ALLOWED_ORIGINS;
}
function restoreMailEnv() {
  for (const [key, value] of Object.entries(initialEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

const calls = [];
const oldFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  calls.push({ url: String(url), init, body: init.body ? JSON.parse(init.body) : null });
  return new Response(JSON.stringify({ id: "mock-accepted" }), { status: 200 });
};

let ipCounter = 1;
function request(body, headers = {}) {
  return new Request("https://catchzone.co.uk/api/villagefront/waitlist", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://catchzone.co.uk",
      "x-forwarded-for": `198.18.10.${ipCounter++}`,
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const validRequest = {
  email: "test@example.org",
  updates: true,
  cz_hp: "",
  submissionId: "vf-unit-test-0001",
};

test("waitlist invalid email or missing consent returns 400 without calling Resend", async () => {
  clearMailEnv();
  calls.length = 0;
  for (const body of [
    { ...validRequest, email: "not-an-email" },
    { ...validRequest, email: "family+<test>@example.org" },
    { ...validRequest, updates: false },
  ]) {
    const response = await waitlist.POST(request(body));
    assert.equal(response.status, 400);
  }
  assert.equal(calls.length, 0);
});
test("waitlist honeypot returns generic success without sending", async () => {
  clearMailEnv();
  calls.length = 0;
  const response = await waitlist.POST(request({ ...validRequest, cz_hp: "bot-filled" }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(calls.length, 0);
});
test("waitlist enforces JSON and same-origin guard without sending", async () => {
  clearMailEnv();
  calls.length = 0;
  assert.equal((await waitlist.POST(request(validRequest, { "content-type": "text/plain" }))).status, 415);
  assert.equal((await waitlist.POST(request(validRequest, { "sec-fetch-site": "cross-site" }))).status, 403);
  assert.equal((await waitlist.POST(request(validRequest, { origin: "https://attacker.invalid" }))).status, 403);
  assert.equal(calls.length, 0);
});
test("waitlist malformed and oversized JSON fail without sending", async () => {
  clearMailEnv();
  calls.length = 0;
  assert.equal((await waitlist.POST(request("{broken"))).status, 400);
  assert.equal((await waitlist.POST(request("x".repeat(9000)))).status, 413);
  assert.equal(calls.length, 0);
});
test("waitlist without Resend configuration returns honest 503 and sends nothing", async () => {
  clearMailEnv();
  calls.length = 0;
  const response = await waitlist.POST(request(validRequest));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, reason: "unconfigured" });
  assert.equal(calls.length, 0);
});
test("waitlist valid submission uses the shared mocked delivery path and fixed CatchZone inbox", async () => {
  clearMailEnv();
  process.env.RESEND_API_KEY = "unit-test-only-not-a-real-key";
  calls.length = 0;
  const response = await waitlist.POST(request({ ...validRequest, email: "family+test@example.org" }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.deepEqual(calls[0].body.to, ["info@catchzone.co.uk"]);
  assert.equal(calls[0].body.reply_to, "family+test@example.org");
  assert.equal(calls[0].init.headers["Idempotency-Key"], "villagefront-waitlist/vf-unit-test-0001");
  assert.ok(calls[0].body.html.includes("family+test@example.org"));
});

try {
  await run();
} finally {
  globalThis.fetch = oldFetch;
  restoreMailEnv();
}
