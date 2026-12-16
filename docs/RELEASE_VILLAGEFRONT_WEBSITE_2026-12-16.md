# VillageFront website launch preparation

This release adds the CatchZone VillageFront overview, the Maple transition and waitlist pages, product privacy/terms/support/deletion/planned-pricing pages, secure browser fallbacks, and server-owned mobile association endpoints. No mobile application files, deployment settings, production secrets, database, billing configuration or production publication were changed.

Mobile association documents stay empty unless verified server configuration is supplied. The Apple file supports an explicit path allowlist. Android `assetlinks.json` cannot encode URL paths; keep it empty until the native intent filters are narrowed to `/apps/villagefront/invite/*` and `/apps/villagefront/recover`, including pre-Android-15 behavior, and signed-device tests confirm no other CatchZone page opens the app.

## Unresolved release gates

- Verify the real ten-character Apple Team ID and Apple bundle identifier.
- Verify the Google Play app-signing SHA-256 fingerprint and Android package name.
- Narrow the native app manifest to the invite and recovery paths, test pre-Android-15 behavior, and complete signed-device association tests before configuring the Android association.
- Configure and test Supabase `APP_INVITE_REDIRECT_URL` and the Auth redirect allowlist; run real new/existing invite and recovery flows in the mobile app.
- Obtain final legal and data-controller approval for VillageFront privacy, terms, deletion and planned pricing copy.
- Run one real, consented Resend waitlist test after owner approval; automated tests use a mocked Resend response and do not send email.
- Keep billing disabled until final prices, purchase flows, store cancellation and entitlement handling are approved and tested.
- Review the Maple campaign copy after the announced 31 December 2026 closure.

## Association configuration

- `VILLAGEFRONT_APPLE_TEAM_ID`: verified uppercase ten-character Apple Team ID.
- `VILLAGEFRONT_APPLE_BUNDLE_ID`: verified reverse-DNS iOS bundle identifier.
- `VILLAGEFRONT_ANDROID_SHA256`: one or more uppercase colon-delimited 32-byte signing fingerprints.
- `VILLAGEFRONT_ANDROID_PACKAGE_NAME`: verified Android application ID.
- `VILLAGEFRONT_ANDROID_PATHS_VERIFIED=true`: only after the native path filters and signed-device checks are complete; Android Digital Asset Links itself is domain-wide.

No VillageFront association variables were set by this release preparation. Keep the values unset until the listed identifiers and device tests are verified; the website serves empty JSON association documents by default.
