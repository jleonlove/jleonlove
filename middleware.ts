import { NextResponse, type NextRequest } from "next/server";
import { allowLocalPilot } from "./lib/pilot-access";

/** No public access to the legacy JSON-store pilot. Health and the public
 * landing page remain accessible. Production authentication and RLS are
 * separately gated; no environment variable can enable this demo in production.
 */
export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/health") return NextResponse.next();
  if (allowLocalPilot(process.env.NODE_ENV, process.env.ATLAS_LOCAL_DEMO) &&
    ["localhost", "127.0.0.1", "[::1]"].includes(request.nextUrl.hostname)) {
    return NextResponse.next();
  }
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ success: false, error: {code: "ATLAS_PILOT_LOCKED", message: "Tenant services are locked pending authenticated storage qualification."} },
      { status: 503, headers: {"Cache-Control":"no-store"} });
  }
  return NextResponse.redirect(new URL("/", request.url));
}
export const config = {
  matcher: ["/dashboard/:path*", "/memory/:path*", "/trust/:path*", "/agents/:path*", "/releases/:path*",
    "/organization/:path*", "/api/:path*"],
};
