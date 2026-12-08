# Stable app download links

- `/download/islamquest`
- `/download/rawdah`

Store destinations are read from the existing case-study project catalogue,
not duplicated or supplied by URL parameters. Rawdah's verified Android
package is `com.catchzone.rawdahcycle`; Apple IDs are `6786728172` (IslamQuest)
and `6816722339` (Rawdah). Both routes retain the same public paths for QR codes.

Recognized iPhone/iPad/iPod and Android user agents receive temporary HTTP 307
redirects. The links are permanent public addresses, but redirect responses
are deliberately not permanent: all responses use `private, no-store` so one
visitor's device destination cannot be cached for another visitor.

Desktop/unknown devices and recognized bots get a server-rendered, accessible
page with both store links. Desktop-mode iPadOS identifies itself as a Mac;
after hydration, the existing browser platform and touch capability resolve
that ambiguity. Without JavaScript or identifiable device hints, both manual
links remain usable. No detection method can distinguish completely identical
or spoofed device hints.

There is no cookie, stored identifier, tracking query parameter, third-party
script or new service. Download pages use `noindex, follow` and are not added to
the marketing sitemap. Unknown app slugs return 404.

## Validation

- `npm run test:downloads`: 27 unit/component checks, including the client
  redirect effect with mocked browser hints.
- On the commercial release candidate, `npm test` passed 197 checks across
  Voice, School HR, Careers, team data, forms, pricing, Connect and downloads.
- `node scripts/downloads/test-download-http.mjs http://127.0.0.1:3001`:
  15 built-app checks passed; redirects are not followed to stores.
- TypeScript, lint and the Node.js 22 production build passed.

Device tests use simulated hints, not physical phones or tablets. No database
tests, real emails or Voice provider calls are needed.
