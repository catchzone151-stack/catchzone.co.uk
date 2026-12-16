"use client";

import { useEffect } from "react";

/**
 * Remove query credentials and fragments from the visible browser history.
 * The server middleware also strips the query before rendering, so neither
 * auth values nor fragment contents enter the page's streamed HTML.
 */
export function StripRecoveryUrl() {
  useEffect(() => {
    if (window.location.search || window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }
  }, []);

  return null;
}
