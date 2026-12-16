import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

const legalPages = {
  privacy: {
    title: "VillageFront Privacy Notice | CatchZone",
    description: "Planned VillageFront data practices for family accounts, Villages, shared access, files, AI-assisted drafts and optional care information.",
    heading: "VillageFront Privacy Notice",
  },
  terms: {
    title: "VillageFront Terms of Use | CatchZone",
    description: "Draft terms for VillageFront accounts, family sharing, AI-assisted drafts, notifications, safety limits and planned subscriptions.",
    heading: "VillageFront Terms of Use",
  },
  support: {
    title: "VillageFront Support | CatchZone",
    description: "Contact CatchZone for VillageFront launch, account, privacy and accessibility questions.",
    heading: "VillageFront Support",
  },
  "data-deletion": {
    title: "VillageFront Account and Village Deletion | CatchZone",
    description: "How to request VillageFront account or whole-Village deletion, export data and manage a store subscription.",
    heading: "Account and Village Data Deletion",
  },
  pricing: {
    title: "VillageFront Planned Pricing | CatchZone",
    description: "Planned UK VillageFront Free and Village Plus reference pricing, limits and included features.",
    heading: "Planned Launch Pricing",
  },
} as const;

type LegalPage = keyof typeof legalPages;
const legalPage = (value: string): value is LegalPage => Object.hasOwn(legalPages, value);

export function generateStaticParams() {
  return Object.keys(legalPages).map((page) => ({ page }));
}

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }): Promise<Metadata> {
  const { page } = await params;
  if (!legalPage(page)) return {};
  const data = legalPages[page];
  return pageMetadata({
    title: data.title,
    description: data.description,
    path: `/apps/villagefront/${page}`,
    image: {
      url: "/villagefront/assets/share.jpg",
      width: 1200,
      height: 630,
      alt: "VillageFront wordmark and illustrated village",
    },
  });
}

function VillageFrontBreadcrumb({ name, page }: { name: string; page: string }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{
        __html: jsonLd(breadcrumbJsonLd([["VillageFront", "/work/villagefront"], [name, `/apps/villagefront/${page}`]])),
      }}
    />
  );
}

function DraftNotice() {
  return (
    <aside className="rounded-2xl border border-accent-cyan/30 bg-accent-cyan/[0.05] p-4 text-sm leading-relaxed text-ink-muted">
      This is launch-preparation copy and requires final legal and data-controller approval. It is not legal certification and does not claim that VillageFront is currently available.
    </aside>
  );
}

function PrivacyContent() {
  return (
    <>
      <DraftNotice />
      <p>CatchZone Ltd (&ldquo;CatchZone&rdquo;, &ldquo;we&rdquo; or &ldquo;us&rdquo;) is preparing VillageFront as a family organisation service. CatchZone Ltd is the intended data controller. Contact: <a className="underline" href="mailto:info@catchzone.co.uk">info@catchzone.co.uk</a>, 124-128 City Road, London EC1V 2NX, United Kingdom.</p>
      <h2>Information the service may handle</h2>
      <p>If you use VillageFront, information may include account email and display name; Village names and settings; People profiles, relationships, selected-person and role settings; invitations; family calendar events, tasks, lists, routines and reminders; photos, screenshots, PDFs, typed notes and emails you choose to forward; and documents and expiry dates.</p>
      <p>People may also choose to record optional care information such as emergency contacts, medication reminders and care notes. This can reveal health information and may be special-category personal data under UK data-protection law. Do not add information unless you have authority to do so and an appropriate lawful basis and any required explicit consent. VillageFront is not an emergency service.</p>
      <h2>Shared access and helpers</h2>
      <p>Village owners and members can invite other people and assign roles or selected-person access. A helper link is intended to expose only one job for a limited time. People who receive information may be able to save or copy it; removing access cannot recall copies already made or messages already delivered. Check a person&rsquo;s access before adding sensitive information.</p>
      <h2>AI-assisted suggestions</h2>
      <p>If you choose an AI-assisted capture feature, selected material may be processed by Anthropic to suggest dates, tasks or other structured details. The suggestion is a draft, not a verified fact. It is not added to your calendar or tasks until a person reviews and confirms it. Avoid including sensitive information that is not needed. The final provider configuration, processing locations and contractual safeguards require verification before launch.</p>
      <h2>Service providers and integrations</h2>
      <ul>
        <li>Supabase is planned for authentication, database and file storage.</li>
        <li>Resend is used for CatchZone website enquiries and may be used for launch-update requests.</li>
        <li>Expo notification services and Apple or Google push services may deliver notifications when enabled.</li>
        <li>Google Calendar, Microsoft calendar services or a device calendar may be accessed only when a user chooses and authorises an integration.</li>
        <li>RevenueCat and Apple/Google store billing apply only if subscriptions are enabled for launch. No subscription is currently offered through this website.</li>
        <li>Hosting and diagnostics providers may process technical data such as request and device information needed for security, reliability and troubleshooting.</li>
      </ul>
      <p>Provider contracts, data locations and international transfer safeguards must be checked before public launch. We will update this notice when verified provider arrangements are known.</p>
      <h2>Why information is used</h2>
      <p>Information is used to operate the features you choose, share information with invited people according to access settings, send requested service notifications, respond to support requests, secure the service, and meet legal obligations. We do not sell personal data or use it for advertising.</p>
      <h2>Children and family information</h2>
      <p>VillageFront is intended to be managed by adults. An adult should create and manage a family Village and decide whether information about a child is necessary and appropriate. Do not create a child account or add child information without the relevant authority, safeguards and consent. The final age and parental-consent model must be confirmed before launch.</p>
      <h2>Retention, export and deletion</h2>
      <p>Information is retained while needed to provide the service and protect its users. We plan to provide export and deletion controls. Whole-Village deletion has a 30-day safety window before permanent deletion; details are on the <Link className="underline" href="/apps/villagefront/data-deletion">data deletion page</Link>. Some limited records may be retained where law requires or permits. Shared copies already downloaded or forwarded by another member may remain outside our control.</p>
      <h2>Security and your rights</h2>
      <p>We plan access controls and security measures appropriate to the service, but no online system can guarantee absolute security. UK residents may have rights to access, correct, erase, restrict or object to processing, and to data portability where applicable. You may complain to the UK Information Commissioner&rsquo;s Office at ico.org.uk. Contact us first at info@catchzone.co.uk so we can try to help.</p>
      <h2>International processing and changes</h2>
      <p>Some providers may process data outside the UK. The launch locations and transfer safeguards have not yet been finally verified, so we will identify them when confirmed. We may update this notice before launch or when processing changes. The effective date will be set after legal/controller approval.</p>
    </>
  );
}

function TermsContent() {
  return (
    <>
      <DraftNotice />
      <p>These draft terms are intended for adult account holders using VillageFront, a CatchZone Ltd service. They are not a current purchase contract because the app has not launched.</p>
      <h2>Accounts and authorised information</h2>
      <p>You must be an adult able to accept these terms. Keep your account secure and provide information you are authorised to add. You are responsible for obtaining any authority or consent needed before adding information about another adult or a child, especially care or health-related information.</p>
      <h2>Villages and shared access</h2>
      <p>Village owners manage invitations, roles and access. Invite only people who should see the information shared with them. A time-limited helper link is limited to the stated job and period; do not forward it to anyone else. We may restrict or remove access to protect people or the service.</p>
      <h2>AI-assisted drafts</h2>
      <p>AI suggestions can be incomplete, inaccurate or out of date. You must check dates, names, tasks and other details before confirming them. VillageFront does not make decisions for you and is not responsible for treating a draft as verified information.</p>
      <h2>Notifications and integrations</h2>
      <p>Notifications can be delayed, blocked, missed or disabled by device settings or providers. Do not rely on them for emergencies, medication decisions or critical deadlines. Calendar access is optional and depends on the permissions and availability of the relevant provider or device.</p>
      <h2>No professional advice or emergency service</h2>
      <p>VillageFront is an organisation tool, not medical, emergency, legal or financial advice. It is not monitored as an emergency service. Contact qualified professionals or emergency services when needed.</p>
      <h2>Plans, subscriptions and statutory rights</h2>
      <p>Any Free or Village Plus plan and prices described on this site are planned only. A subscription will be offered only if and when checkout is enabled and the final price and terms are shown before purchase. If a subscription is sold through Apple or Google, cancellation and billing are managed through the relevant store, subject to your statutory rights. Nothing in these terms removes consumer rights that cannot legally be excluded.</p>
      <h2>Availability and changes</h2>
      <p>Features may change during preparation or operation. We will provide required notices for material changes, suspension or closure and will explain export and deletion options where applicable. These draft terms require legal approval before launch.</p>
    </>
  );
}

function SupportContent() {
  return (
    <>
      <p>VillageFront is in launch preparation. For accessibility, privacy, account, invitation or product questions, email <a className="underline" href="mailto:info@catchzone.co.uk?subject=VillageFront%20support">info@catchzone.co.uk</a> and include &ldquo;VillageFront support&rdquo; in the subject.</p>
      <div className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="mt-0">What to include</h2>
        <p>Describe the screen or issue and the device type. Do not email passwords, sign-in codes, invitation tokens, medical details or copies of identity documents.</p>
      </div>
      <h2>Account and data requests</h2>
      <p>For a deletion request, see <Link className="underline" href="/apps/villagefront/data-deletion">Account and Village Data Deletion</Link>. For privacy questions, read the <Link className="underline" href="/apps/villagefront/privacy">VillageFront Privacy Notice</Link>.</p>
      <h2>Response</h2>
      <p>We will review messages during normal business hours. Do not use this address for emergencies; contact local emergency services instead.</p>
      <p>CatchZone Ltd, 124-128 City Road, London EC1V 2NX, United Kingdom.</p>
    </>
  );
}

function DeletionContent() {
  return (
    <>
      <DraftNotice />
      <p>When VillageFront launches, account and Village owners will be able to request deletion in the app. These steps describe the planned controls; if the option is not visible, email <a className="underline" href="mailto:info@catchzone.co.uk?subject=VillageFront%20deletion%20request">info@catchzone.co.uk</a>.</p>
      <h2>Delete your account</h2>
      <ol>
        <li>Open VillageFront and go to <strong>Settings → Account → Delete account</strong>.</li>
        <li>Review the information about what will be removed and confirm the request.</li>
        <li>If you cannot sign in, email us from the account email address and ask for account deletion. We may need to verify ownership before acting.</li>
      </ol>
      <p>Deleting your account is different from deleting a whole Village. It does not automatically erase information that another Village owner is entitled to retain or copies another person has already exported, downloaded or forwarded.</p>
      <h2>Delete an entire Village</h2>
      <ol>
        <li>Only the Village owner can start whole-Village deletion. Open <strong>Settings → Villages → choose the Village → Delete Village</strong>.</li>
        <li>Export anything you need and review the members and files affected before confirming.</li>
        <li>The existing 30-day safety window allows the owner to cancel or restore the deletion request before permanent deletion. After the window, active Village data is scheduled for removal, subject to limited legal or security retention.</li>
      </ol>
      <p>Removing a Village does not erase copies members already saved outside the service, nor does it delete a person&rsquo;s separate account in another Village.</p>
      <h2>Before you request deletion</h2>
      <p>Export your calendar, documents and other data where an export option is provided. Ask other members to save anything they are entitled to keep. We may retain a limited record of a request or transaction when required by law or needed to prevent abuse.</p>
      <h2>Cancel a store subscription separately</h2>
      <p>Deleting a Village or account does not necessarily cancel a store subscription. Cancel it separately in the Apple App Store or Google Play account used to purchase it. Billing and cancellation are handled by the store.</p>
    </>
  );
}

function PricingContent() {
  return (
    <>
      <DraftNotice />
      <p className="rounded-2xl border border-accent-cyan/30 bg-accent-cyan/[0.05] p-4 font-semibold text-ink">Planned launch pricing only — not a current offer. There is no checkout, purchase or guaranteed trial available from this website.</p>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-3xl border border-line bg-surface p-6">
          <h2 className="mt-0">Free · £0</h2>
          <ul>
            <li>One owned Village</li>
            <li>Up to 10 active members</li>
            <li>10 shared AI scans per UTC month</li>
            <li>500 MiB storage</li>
          </ul>
        </section>
        <section className="rounded-3xl border border-accent-cyan/30 bg-accent-cyan/[0.04] p-6">
          <h2 className="mt-0">Village Plus · planned UK reference</h2>
          <p><strong>£4.99 monthly</strong> or <strong>£39.99 yearly</strong></p>
          <ul>
            <li>Up to three owned or sponsored active Village slots</li>
            <li>100 shared AI scans</li>
            <li>10 GiB shared storage</li>
            <li>Supported calendar integrations and automatic routines</li>
            <li>Extra responsibility safeguards</li>
          </ul>
        </section>
      </div>
      <h2>Ownership slots</h2>
      <p>An invitation to join another person&rsquo;s Village does not use one of your own ownership or sponsorship slots. Final limits and billing terms will be shown before any subscription is offered.</p>
    </>
  );
}

const content: Record<LegalPage, (props: { page: string }) => React.ReactNode> = {
  privacy: PrivacyContent,
  terms: TermsContent,
  support: SupportContent,
  "data-deletion": DeletionContent,
  pricing: PricingContent,
};

export default async function VillageFrontLegalPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  if (!legalPage(page)) notFound();
  const data = legalPages[page];
  const Content = content[page];
  return (
    <main className="pt-32 pb-24">
      <VillageFrontBreadcrumb name={data.heading} page={page} />
      <div className="shell max-w-4xl">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-faint">
          <Link className="underline underline-offset-2 hover:text-ink" href="/work/villagefront">VillageFront</Link>
          <span aria-hidden="true"> / </span><span>{data.heading}</span>
        </nav>
        <p className="mono text-xs uppercase tracking-[0.22em] text-accent-cyan">VillageFront · launch preparation</p>
        <h1 className="mt-3 font-display text-3xl font-bold text-ink md:text-5xl">{data.heading}</h1>
        {page === "privacy" || page === "terms" || page === "data-deletion" ? (
          <p className="mt-3 text-sm text-ink-faint">Draft for final legal and controller approval</p>
        ) : null}
        <article className="prose-villagefront mt-9 space-y-5 text-sm leading-relaxed text-ink-muted [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal [&_strong]:text-ink [&_a]:text-accent-cyan">
          <Content page={page} />
        </article>
        <nav aria-label="VillageFront information pages" className="mt-12 flex flex-wrap gap-x-5 gap-y-3 border-t border-line pt-6 text-sm">
          {Object.entries(legalPages).map(([slug, item]) => (
            <Link key={slug} href={`/apps/villagefront/${slug}`} className="underline underline-offset-4 hover:text-accent-cyan">{item.heading}</Link>
          ))}
          <Link href="/villagefront/maple" className="underline underline-offset-4 hover:text-accent-cyan">Maple transition</Link>
        </nav>
      </div>
    </main>
  );
}
