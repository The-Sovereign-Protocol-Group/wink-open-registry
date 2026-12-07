import type { RegistryCase } from "./types";
import { GITHUB_REPO } from "./constants";

/**
 * Deterministic JSON: keys sorted recursively, no whitespace. Two inspectors
 * with the same evidence must produce a byte-identical hash.
 */
export function canonicalize(value: unknown): string {
  return JSON.stringify(sortDeep(value));
}

function sortDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) {
      const v = obj[key];
      if (v !== undefined) out[key] = sortDeep(v);
    }
    return out;
  }
  return value;
}

export function prettyJson(value: unknown): string {
  return JSON.stringify(sortDeep(value), null, 2);
}

/**
 * SHA-256 via Web Crypto. Available in every modern browser and in Node 18+.
 */
export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const data =
    typeof input === "string" ? new TextEncoder().encode(input) : input;
  const buffer = await crypto.subtle.digest("SHA-256", data as unknown as BufferSource);
  return [...new Uint8Array(buffer)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** WINK-YYYY-MM-XXXX — XXXX is a base36 slice of the hash, uppercased. */
export function generateCaseId(args: {
  submittedAt?: Date;
  host: string;
  wallet: string | null;
  entropy: string;
}): string {
  const date = args.submittedAt ?? new Date();
  const yyyy = date.getUTCFullYear().toString();
  const mm = (date.getUTCMonth() + 1).toString().padStart(2, "0");
  const seed = `${args.host}|${args.wallet ?? "anon"}|${args.entropy}|${date.toISOString()}`;
  const digest = fnv1a(seed).toString(36).toUpperCase().padStart(4, "0").slice(0, 4);
  return `WINK-${yyyy}-${mm}-${digest}`;
}

function fnv1a(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function signedMessageFor(caseId: string, hash: string): string {
  return `wink-report:${caseId}:sha256:${hash}`;
}

/** The JSON that is hashed and signed. Public metadata only — no raw images. */
export type CasePayload = Omit<RegistryCase, "source" | "challenged">;

export function buildCasePayload(c: RegistryCase): CasePayload {
  const { source: _source, challenged: _challenged, ...rest } = c;
  return rest;
}

export function caseHash(payload: CasePayload): Promise<string> {
  return sha256Hex(canonicalize(payload));
}

export function prPathFor(caseId: string): string {
  return `cases/pending/${caseId}.json`;
}

export function githubIssueUrl(args: { caseId: string; title: string; body: string }): string {
  const params = new URLSearchParams({
    title: args.title,
    body: args.body,
    labels: "red-flag,case-submission,l2-staging",
  });
  return `https://github.com/${GITHUB_REPO}/issues/new?${params.toString()}`;
}
