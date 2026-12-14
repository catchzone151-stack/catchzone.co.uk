import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Lumi Privacy Policy",
  description: "Privacy policy for Lumi: Period & Cycle Tracker by CatchZone Ltd.",
  alternates: { canonical: "/lumi/privacy/" },
};

const sections = [
  {
    "title": "Your health records stay on this device",
    "body": "No Lumi account or cloud sync. Menstrual records stay in local storage; optional Plus purchase verification uses RevenueCat and your app store. Files leave the app when you choose to save or share them."
  },
  {
    "title": "About this Lumi-specific policy",
    "body": "Lumi is a personal cycle-tracking and wellbeing app by CatchZone Ltd. This policy explains Lumi on Android, iOS (when available) and in a browser. It distinguishes sensitive health records stored on your device from the limited information used by purchase services. The general CatchZone website policy describes other services, including accounts and syncing; those descriptions do not describe Lumi. This dedicated policy governs Lumi."
  },
  {
    "title": "No Lumi account or cloud sync",
    "body": "Lumi has no account registration, sign-in, email requirement, cloud sync or Lumi-hosted database for menstrual records. Your Google Play or Apple App Store account is separate from Lumi and is used by the relevant store if you buy or restore Lumi Plus. CatchZone cannot look up or recover your locally stored history from a Lumi account."
  },
  {
    "title": "Sensitive information you enter and generate",
    "body": "Lumi handles sensitive menstrual and wellbeing information: period and cycle dates, flow, spotting, discharge colour, pain, symptoms, mood, energy, hydration, notes, custom tags and Prep Planner events. It also stores your name or nickname if entered, calculated cycle history and predictions, reminder choices, themes, badges and other preferences. Imported records are stored locally too. Cycle calculations and insights are produced on your device, not by sending these records to a Lumi server."
  },
  {
    "title": "Local storage and retention",
    "body": "Menstrual records are stored in the local LumiDB database using IndexedDB. Settings and app-lock verification values use local app or browser storage, including localStorage. On Android and iOS these are within the app’s local storage; in a browser they belong to that browser profile and site. Records remain until you change or delete them, clear app or site storage, or delete the installed app (offloading on iOS is not deletion). Browser storage can also be removed by browser cleanup or private-browsing rules. Lumi does not separately encrypt the live health database: protection depends on your device, operating system and browser security. Keep your device locked and make a backup if you need to preserve history."
  },
  {
    "title": "Optional Lumi Plus and RevenueCat",
    "body": "Lumi Plus is optional; free tracking does not require a purchase. In the installed app, when billing is configured, Lumi uses RevenueCat and the app store to load offers, verify and restore purchases, and maintain your Plus entitlement. Verification can run when the app starts, including before you buy anything; it is not limited to tapping Buy. RevenueCat uses a generated app-user identifier (pseudonymous, not a Lumi account) and can process purchase receipts or tokens, transaction and subscription status, and technical information such as platform, app/device details and network address. Lumi does not attach menstrual logs, notes, cycle predictions, your nickname or app-lock secrets to these requests. Payment is handled by Google Play on Android and by the App Store on iOS; CatchZone does not receive payment-card details. Purchase services have their own privacy and retention practices; see revenuecat.com/privacy and Google Play’s or Apple’s privacy information. Browser preview does not enable native billing."
  },
  {
    "title": "Advertising, analytics and other services",
    "body": "Lumi does not sell menstrual records, show ads, or use an advertising tracker or app-usage analytics service. No separate crash-reporting service is configured in Lumi. This does not mean the installed app never connects to the internet: purchase verification can contact RevenueCat and the app store, which may process operational diagnostics. If you choose to rate the app, the store handles the rating. Opening external links or using a hosted browser preview also involves the website/browser and their own privacy practices; this policy is not a promise about a website host’s access logs."
  },
  {
    "title": "App updates",
    "body": "On installed apps, Lumi may check the relevant app store for a newer version. Google Play or Apple may process standard technical information, such as your network address, during this check. Lumi does not send your menstrual records, notes, name or app-lock information with the update check. Update notices are optional; installing updates is handled by the relevant store."
  },
  {
    "title": "Local reminders and notifications",
    "body": "Reminders are optional and scheduled locally by the Android or iOS operating system, using the reminder preferences and dates needed for scheduling. Lumi does not send your health records to a remote push-notification server. You can change or disable reminders in Settings and manage notification permission and lock-screen visibility in your device settings. Reminder wording is designed to be discreet, but the app name, timing or context may still reveal that you use Lumi or allow someone to infer health information. An app PIN does not hide notifications from the operating system or anyone who can see them. Native reminders are not available in the browser preview."
  },
  {
    "title": "PIN, recovery and biometric app lock",
    "body": "Optional PIN and biometric locks restrict access through Lumi’s interface; they do not encrypt the health database or exported files and are not a substitute for a secure device lock. Newly created PINs and security answers use salted PBKDF2 verification hashes; older supported hashes are upgraded after successful verification. A recovery question and verification value are stored locally if you set recovery up. Biometric checks are performed by the operating system on supported devices; Lumi does not receive fingerprint or face templates. App-lock credentials and the recovery question are excluded from Lumi backup files. If you cannot unlock or use recovery, the destructive reset option deletes local records rather than recovering them from a server."
  },
  {
    "title": "Imports, backups, exports and sharing",
    "body": "Imports, .lumibackup creation/restoration and PDF report generation run locally. A Lumi backup contains health records, cycle history, Prep Planner events and supported preferences; it excludes PIN/security-answer verification values, the recovery question and purchase/entitlement state. Backups are not encrypted unless you choose password protection. Password-protected backups use AES-GCM encryption with a password-derived key; Lumi cannot recover a forgotten password. PDF reports and unprotected backups are readable files. On installed apps, export/share uses a temporary app-cache file and attempts to remove it afterwards; in a browser you download a file. The destination you choose may be another app, email, shared storage or a cloud drive. Once saved or shared, copies are controlled by that destination and are not protected by Lumi’s app lock. Restore purchases separately through the app store; a backup cannot grant Plus."
  },
  {
    "title": "Automatic backups and moving devices",
    "body": "The Android app is configured to disable automatic app cloud backups and to exclude its app-data domains from Android cloud backup and device-to-device transfer. Lumi itself provides no automatic cloud backup or sync. On iOS, device backup behaviour is controlled by the operating system and device settings; do not assume the app PIN protects device backups. Apple does not provide a general-purpose app screenshot-blocking guarantee. To move history, create your own .lumibackup file and restore it on the other device; password protection is recommended. This configuration does not control screenshots, copies you export, services you choose to share with, or every device/browser provider’s behavior. Do not rely on uninstalling and reinstalling to recover history."
  },
  {
    "title": "Deleting local data and external copies",
    "body": "Use Settings → Danger zone → Clear all data, or the delete-everything control in Privacy vault. Lumi first attempts to cancel its native reminders, then clears logs, cycle history and Prep Planner events and removes its local web settings and session storage. If deletion reports an error, retry rather than assuming it completed. Deleting the installed app generally removes its local app data; offloading on iOS is not equivalent to deleting; browser users must clear the site’s storage separately. These actions do not delete downloaded backups, PDFs, screenshots, shared files, email attachments, recipients’ copies, or purchase records held by RevenueCat and the store. Remove external copies yourself and contact the relevant service for its records. Local deletion is not a guarantee of forensic secure erasure and does not cancel a subscription; manage subscriptions in the relevant app store. There is no Lumi account to delete."
  },
  {
    "title": "Your choices and contacting us",
    "body": "You can use Lumi without Plus, choose what to log, edit or delete entries, turn off reminders, export records and clear local data. CatchZone cannot retrieve locally stored health records on your behalf. If you email support, we receive your email address and the message or attachments you send; do not include sensitive health files unless you choose to share them for that purpose. For privacy questions, corrections or requests relating to information you have sent to CatchZone, contact info@catchzone.co.uk. Purchase-related records are also subject to RevenueCat’s and the store’s own processes."
  },
  {
    "title": "Age and health information",
    "body": "Lumi is intended for people aged 13 and over, not children under 13. A parent or guardian concerned about information on a child’s device should remove it locally and can contact info@catchzone.co.uk for guidance. Lumi provides general educational and wellbeing information, not diagnosis or medical treatment. Cycle and fertile-window predictions are estimates and must not be used as contraception; seek a healthcare professional for medical concerns."
  },
  {
    "title": "Policy updates and website copy",
    "body": "Changes to this Lumi-specific policy will be provided in the app and its dedicated website copy. For the current website policy, visit https://catchzone.co.uk/lumi/privacy/. Contact: info@catchzone.co.uk."
  }
] as const;

export default function LumiPrivacyPage() {
  return (
    <main className="pt-32 pb-24">
      <article className="shell max-w-2xl">
        <h1 className="font-display text-3xl font-bold text-ink md:text-4xl">Lumi — Privacy Policy</h1>
        <p className="mt-3 text-sm text-ink-muted">Last updated: December 2026</p>
        <div className="mt-10 space-y-6 text-sm leading-relaxed text-ink-muted">
          {sections.map(section => (
            <section key={section.title}>
              <h2 className="mb-2 font-display text-lg font-bold text-ink">{section.title}</h2>
              <p>{section.body}</p>
            </section>
          ))}
          <p>Contact: <a className="underline" href="mailto:info@catchzone.co.uk">info@catchzone.co.uk</a></p>
          <p><Link className="underline" href="/privacy/">CatchZone general privacy policy</Link></p>
        </div>
      </article>
    </main>
  );
}
