"use client";

import { useEffect } from "react";
import { downloadPlatform } from "@/lib/downloads/device";

/** Resolve desktop-mode iPads after hydration; ordinary desktops stay put. */
export function DeviceRedirect({ appStoreUrl, playStoreUrl }: {
  appStoreUrl: string;
  playStoreUrl: string;
}) {
  useEffect(() => {
    const platform = downloadPlatform({
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      maxTouchPoints: navigator.maxTouchPoints,
    });
    if (platform) {
      window.location.replace(platform === "ios" ? appStoreUrl : playStoreUrl);
    }
  }, [appStoreUrl, playStoreUrl]);
  return null;
}
