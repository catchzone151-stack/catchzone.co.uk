export type DownloadPlatform = "ios" | "android" | null;

/**
 * Ephemeral device hints only: no cookies, persistence or fingerprinting.
 * Desktop-mode iPads share the Mac user agent and need the browser's touch hint.
 */
export function downloadPlatform({
  userAgent = "",
  platform = "",
  maxTouchPoints = 0,
}: {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
}): DownloadPlatform {
  if (/bot|crawler|spider|slurp|facebookexternalhit|bingpreview/i.test(userAgent)) return null;
  if (/Windows Phone/i.test(userAgent)) return null;
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  if (
    (/Macintosh/i.test(userAgent) || platform === "MacIntel") &&
    Number.isFinite(maxTouchPoints) &&
    maxTouchPoints > 1
  ) return "ios";
  return null;
}
