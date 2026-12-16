import { NextResponse } from "next/server";
import { NO_STORE_HEADERS } from "@/lib/api/http";
import { getReqResConfig } from "@/lib/reqres/config";

export const dynamic = "force-dynamic";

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
        fallback: config.simulateFailures,
      },
    },
    { headers: NO_STORE_HEADERS },
  );
}
