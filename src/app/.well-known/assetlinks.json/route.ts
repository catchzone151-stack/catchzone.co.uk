import { androidAssociationFromEnv } from "@/lib/villagefront/associations";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(androidAssociationFromEnv(), {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
