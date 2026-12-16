const APPLE_PATHS = [
  "/apps/villagefront/invite/*",
  "/apps/villagefront/recover",
] as const;

const EMPTY_APPLE = { applinks: { apps: [] as string[], details: [] as { appID: string; paths: string[] }[] } };

export type AssociationEnvironment = Record<string, string | undefined>;

/** Apple App Store Connect Team IDs are exactly ten uppercase alphanumerics. */
export function normalizeAppleTeamId(value: string | undefined): string | null {
  const candidate = value?.trim() ?? "";
  return /^[A-Z0-9]{10}$/.test(candidate) ? candidate : null;
}

/** Accept only complete, uppercase, colon-delimited SHA-256 certificate fingerprints. */
export function parseAndroidSha256(value: string | undefined): string[] {
  if (!value?.trim()) return [];
  const entries = value.split(",").map((entry) => entry.trim());
  const fingerprintPattern = /^(?:[A-F0-9]{2}:){31}[A-F0-9]{2}$/;
  if (entries.some((entry) => !fingerprintPattern.test(entry))) return [];
  return [...new Set(entries)];
}

function validAppleBundleId(value: string | undefined): string | null {
  const candidate = value?.trim() ?? "";
  return /^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(candidate) ? candidate : null;
}

function validAndroidPackage(value: string | undefined): string | null {
  const candidate = value?.trim() ?? "";
  return /^[a-zA-Z_][a-zA-Z0-9_]*(?:\.[a-zA-Z_][a-zA-Z0-9_]*)+$/.test(candidate) ? candidate : null;
}

/**
 * Empty associations are the default. The app identifiers are separate
 * deployment settings because neither is stored in this website repository.
 */
export function appleAssociationFromEnv(env: AssociationEnvironment = process.env) {
  const teamId = normalizeAppleTeamId(env.VILLAGEFRONT_APPLE_TEAM_ID);
  const bundleId = validAppleBundleId(env.VILLAGEFRONT_APPLE_BUNDLE_ID);
  if (!teamId || !bundleId) return EMPTY_APPLE;
  return {
    applinks: {
      apps: [] as string[],
      details: [{ appID: `${teamId}.${bundleId}`, paths: [...APPLE_PATHS] }],
    },
  };
}

/**
 * Android Digital Asset Links do not encode URL-path allowlists. Keep the
 * document empty until the native app's manifest path filters have been
 * reviewed and verified; that explicit gate prevents a domain-wide claim
 * from accidentally opening unrelated CatchZone pages in the app.
 */
export function androidAssociationFromEnv(env: AssociationEnvironment = process.env) {
  const packageName = validAndroidPackage(env.VILLAGEFRONT_ANDROID_PACKAGE_NAME);
  const fingerprints = parseAndroidSha256(env.VILLAGEFRONT_ANDROID_SHA256);
  if (
    !packageName ||
    fingerprints.length === 0 ||
    env.VILLAGEFRONT_ANDROID_PATHS_VERIFIED !== "true"
  ) {
    return [];
  }
  return [{
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: packageName,
      sha256_cert_fingerprints: fingerprints,
    },
  }];
}

export function emptyAppleAssociation() {
  return { applinks: { apps: [], details: [] } };
}
