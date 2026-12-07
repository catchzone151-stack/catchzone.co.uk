/**
 * Compatibility alias: pages cached before CatchZone Connect replaced the
 * earlier website assistant may still post here. Same validation, rate
 * limiting and delivery as /api/connect/enquiry.
 */
export { POST } from "@/app/api/connect/enquiry/route";

export const dynamic = "force-dynamic";
