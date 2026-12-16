import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * The legacy static site under public/apps/** relies on directory-index
 * resolution (e.g. /apps/islamquest/ -> apps/islamquest/index.html), which
 * the classic `serve` static server did automatically but Next's public/
 * file handler does not. This preserves every existing app URL without
 * having to enumerate ~40 legacy directories by hand.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The App Router includes the request URL in its streamed Flight payload.
  // Redirect before rendering so no incoming recovery query can enter HTML,
  // scripts, headers or framework navigation state.
  if (pathname === "/apps/villagefront/recover" && request.nextUrl.search) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.search = "";
    cleanUrl.hash = "";
    const response = NextResponse.redirect(cleanUrl, 307);
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
    );
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  }

  // VillageFront now has real App Router pages and explicit redirects under
  // /apps/villagefront. Do not send those routes to a legacy directory index.
  // Its public pages and private fallbacks apply their own crawler/cache
  // policies in Next config and page metadata.
  if (pathname === "/apps/villagefront" || pathname.startsWith("/apps/villagefront/")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/apps") && !pathname.split("/").pop()?.includes(".")) {
    const normalized = pathname.endsWith("/") ? pathname : `${pathname}/`;
    const url = request.nextUrl.clone();
    url.pathname = `${normalized}index.html`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/apps/:path*",
};
