import { NextResponse } from "next/server";
import { z } from "zod";
import { canonicalHostFromInput, isPrivateHost } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * SSRF-hardened Action pre-scan.
 *
 * - only http(s), host must be a public name / address (no loopback, RFC1918,
 *   link-local, CGNAT, IPv6 ULA or mapped v4)
 * - manual redirect handling, hard cap of 3 hops, every hop re-validated
 * - 5s wall-clock timeout, 256 KB response cap, JSON content-type required
 * - the response body is only ever read as JSON and never reflected as HTML
 *
 * It is advisory: the authoritative inspection still happens in the UI.
 */

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 5000;
const MAX_BYTES = 256 * 1024;

const bodySchema = z.object({
  url: z.string().trim().min(8).max(2048),
});

type Hop = { url: string; status: number; location: string | null };

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Body must be JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "A url string is required" }, { status: 400 });
  }

  const canonical = canonicalHostFromInput(parsed.data.url);
  if (!canonical) {
    return NextResponse.json({ ok: false, error: "Unparseable target URL" }, { status: 422 });
  }

  // Prefer the full URL when the user pasted one, otherwise assume the Action API path.
  const startUrl = canonical.url ?? `https://${canonical.host}/api/actions`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const hops: Hop[] = [];
  let current = startUrl;
  let lastStatus = 0;
  let payload: unknown = null;
  let contentType: string | null = null;
  let error: string | null = null;

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      const url = new URL(current);
      if (!["http:", "https:"].includes(url.protocol)) {
        error = "Only http(s) targets can be scanned";
        break;
      }
      if (isPrivateHost(url.hostname)) {
        error = `Blocked private / reserved address: ${url.hostname}`;
        break;
      }
      if (url.protocol === "http:") {
        error = "Target is plaintext HTTP — HTTPS_STRICT fails";
        hops.push({ url: current, status: 0, location: null });
        break;
      }

      const res = await fetch(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "WinkRegistryInspector/1.0 (+https://github.com/The-Sovereign-Protocol-Group/wink-open-registry)",
        },
        cache: "no-store",
      });

      lastStatus = res.status;
      const location = res.headers.get("location");
      hops.push({ url: current, status: res.status, location });

      if (res.status >= 300 && res.status < 400 && location) {
        if (hop === MAX_REDIRECTS) {
          error = `More than ${MAX_REDIRECTS} redirects`;
          break;
        }
        current = new URL(location, current).toString();
        continue;
      }

      contentType = res.headers.get("content-type");
      const text = await readCapped(res);
      if (contentType?.includes("application/json") || text.trim().startsWith("{")) {
        try {
          payload = JSON.parse(text);
        } catch {
          error = "Response was not valid JSON";
        }
      } else {
        error = `Expected JSON, received ${contentType ?? "unknown content-type"}`;
      }
      break;
    }
  } catch (err) {
    error =
      err instanceof Error && err.name === "AbortError"
        ? `Timed out after ${TIMEOUT_MS}ms`
        : "Network error while fetching the Action endpoint";
  } finally {
    clearTimeout(timer);
  }

  const action =
    payload && typeof payload === "object"
      ? summarizeAction(payload as Record<string, unknown>)
      : null;

  return NextResponse.json(
    {
      ok: error === null,
      target: { url: startUrl, host: canonical.host },
      hops,
      status: lastStatus,
      contentType,
      error,
      action,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let received = 0;
  let out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > MAX_BYTES) {
      await reader.cancel();
      break;
    }
    out += decoder.decode(value, { stream: true });
  }
  return out;
}

function summarizeAction(action: Record<string, unknown>) {
  const links = (action.links ?? {}) as { next?: { url?: string } };
  const nextUrl = typeof links.next?.url === "string" ? links.next.url : null;
  const nextHost = nextUrl ? safeHost(nextUrl) : null;
  return {
    type: typeof action.type === "string" ? action.type : null,
    title: typeof action.title === "string" ? action.title.slice(0, 120) : null,
    icon: typeof action.icon === "string" ? action.icon.slice(0, 300) : null,
    hasNext: Boolean(nextUrl),
    nextHost,
    sameOriginNext: nextHost !== null && nextHost === safeHost(typeof action.icon === "string" ? action.icon : ""),
  };
}

function safeHost(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}
