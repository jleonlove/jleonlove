import packageJson from "@/package.json";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    status: "ok",
    readiness: "blocked_pending_authenticated_persistence_and_external_gates",
    service: "atlas-web",
    release: packageJson.atlasRelease,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown",
    timestamp: new Date().toISOString(),
  }, { headers: { "Cache-Control": "no-store" } });
}
