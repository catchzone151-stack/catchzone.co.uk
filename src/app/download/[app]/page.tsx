import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { downloadApp } from "@/data/downloads";
import { downloadPlatform } from "@/lib/downloads/device";
import { pageMetadata } from "@/lib/seo";
import { DeviceRedirect } from "@/components/downloads/DeviceRedirect";
import { DownloadChoices } from "@/components/downloads/DownloadChoices";

// These are permanent public URLs, NOT permanently cached device redirects.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ app: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { app } = await params;
  const details = downloadApp(app);
  if (!details) notFound();
  return pageMetadata({
    title: `Download ${details.name} | CatchZone`,
    description: `Get ${details.name} from the official App Store or Google Play listing.`,
    path: `/download/${app}`,
    noindex: true,
  });
}

export default async function DownloadPage({ params }: Props) {
  const { app } = await params;
  const details = downloadApp(app);
  if (!details) notFound();
  const requestHeaders = await headers();
  const platform = downloadPlatform({ userAgent: requestHeaders.get("user-agent") || "" });
  if (platform) redirect(platform === "ios" ? details.appStoreUrl : details.playStoreUrl);
  return (
    <>
      <DownloadChoices {...details} />
      <DeviceRedirect appStoreUrl={details.appStoreUrl} playStoreUrl={details.playStoreUrl} />
    </>
  );
}
