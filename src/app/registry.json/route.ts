import { NextResponse } from "next/server";
import { getRegistry } from "@/lib/registry-server";

export const runtime = "nodejs";

/** Static-looking alias so consumers can point at /registry.json directly. */
export async function GET() {
  const { data, live } = await getRegistry();
  return NextResponse.json(data, {
    headers: {
      "X-Registry-Source": live ? "github" : "demo",
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
