import { NextResponse } from "next/server";
import { listCaseFiles, loadCaseFile } from "@/lib/github";
import { registryCaseSchema } from "@/lib/validation";
import type { RegistryCase } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILES = 60;

/**
 * GitOps queue source: reads cases/pending/*.json + cases/finalized/*.json from
 * the public repo. Returns `source: "github"` records only — demo fixtures and
 * locally staged cases are merged on the client so the labelling stays honest.
 */
export async function GET() {
  const [pending, finalized] = await Promise.all([
    listCaseFiles("pending"),
    listCaseFiles("finalized"),
  ]);

  if (!pending || !finalized) {
    return NextResponse.json(
      { cases: [], live: false, error: "GitHub case directory unavailable" },
      { status: 200 },
    );
  }

  const targets: { kind: "pending" | "finalized"; name: string }[] = [
    ...pending.slice(0, MAX_FILES).map((name) => ({ kind: "pending" as const, name })),
    ...finalized.slice(0, MAX_FILES).map((name) => ({ kind: "finalized" as const, name })),
  ];

  const settled = await Promise.all(
    targets.map(async (t) => {
      const data = await loadCaseFile<Record<string, unknown>>(t.kind, t.name);
      if (!data) return null;
      const parsed = registryCaseSchema.safeParse({ source: "github", ...data });
      return parsed.success ? ({ ...parsed.data, source: "github" } as RegistryCase) : null;
    }),
  );

  const cases = settled.filter((c): c is RegistryCase => c !== null);

  return NextResponse.json(
    { cases, live: true, error: null, count: cases.length },
    {
      headers: {
        "X-Registry-Source": "github",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
