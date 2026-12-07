import type { Metadata } from "next";
import { CommercialServicePage } from "@/components/services/CommercialServicePage";
import { servicePages } from "@/data/servicePages";
import { pageMetadata } from "@/lib/seo";

const page = servicePages["ai-automation"];

export const metadata: Metadata = pageMetadata({ title: page.title, description: page.description, path: page.path });

export default function AiAutomationPage() {
  return <CommercialServicePage page={page} />;
}
