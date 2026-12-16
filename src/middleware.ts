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
  // Strip auth query data before rendering the recovery fallback so tokens
  // never appear in HTML, scripts or framework navigation state.
  if (pathname === "/apps/villagefront/recover" && request.nextUrl.search) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.search = "";
    return NextResponse.rewrite(cleanUrl);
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
