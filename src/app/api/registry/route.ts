import { NextResponse } from "next/server";
import { getRegistry } from "@/lib/registry-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dialect-compatible registry endpoint.
 * GET /api/registry            → full snapshot (trusted / watchlist / malicious)
 * GET /api/registry?format=dialect → actions.json-style allow/block rules
 */
export async function GET(request: Request) {
  const { data, live } = await getRegistry();
  const url = new URL(request.url);
  const format = url.searchParams.get("format");

  if (format === "dialect") {
    return NextResponse.json(
      {
        rules: [
          {
            pathPattern: "/**",
            apiPath: "/**",
            trusted: data.trusted.map((h) => h.host),
            watchlist: data.watchlist.map((h) => h.host),
            blocked: data.malicious.map((h) => h.host),
          },
        ],
        meta: { version: data.version, live, generatedAt: new Date().toISOString() },
      },
      { headers: { "X-Registry-Source": live ? "github" : "demo" } },
    );
  }

  return NextResponse.json(
    {
      version: data.version,
      updatedAt: data.updatedAt,
      trusted: data.trusted,
      watchlist: data.watchlist,
      malicious: data.malicious,
      meta: {
        servedFrom: live ? "github-registry.json" : "bundled-demo-snapshot",
        generatedAt: new Date().toISOString(),
        counts: {
          trusted: data.trusted.length,
          watchlist: data.watchlist.length,
          malicious: data.malicious.length,
        },
      },
    },
    { headers: { "X-Registry-Source": live ? "github" : "demo" } },
  );
}
