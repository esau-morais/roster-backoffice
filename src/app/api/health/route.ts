import { NextResponse } from "next/server";
import { getReqResConfig } from "@/lib/reqres/config";

export const dynamic = "force-dynamic";

/** Liveness probe used by Docker, Playwright and CI. */
export function GET() {
  const config = getReqResConfig();
  return NextResponse.json(
    {
      status: "ok",
      service: "roster-backoffice",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      reqres: {
        baseUrlConfigured: Boolean(process.env.REQRES_API_BASE_URL?.trim()),
        apiKeyConfigured: Boolean(config.apiKey),
        fallback: config.fallback,
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
