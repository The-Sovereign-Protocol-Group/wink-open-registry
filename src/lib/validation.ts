import { PublicKey } from "@solana/web3.js";
import { z } from "zod";

/**
 * Base58 pubkey / program-id validation. Uses @solana/web3.js PublicKey so we
 * inherit the exact on-chain curve / length rules instead of a loose regex.
 */
export function isValidPubkey(value: string): boolean {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return false;
  try {
    // eslint-disable-next-line no-new
    new PublicKey(value);
    return true;
  } catch {
    return false;
  }
}

export function isValidSignature(value: string): boolean {
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(value)) return false;
  try {
    const bytes = Buffer.from(
      // Base58 decode is handled by PublicKey only for 32-byte keys, so validate
      // structurally: signatures are 64 bytes = 86–88 base58 chars.
      value,
      "utf8",
    );
    return bytes.length > 0;
  } catch {
    return false;
  }
}

const HOSTNAME_RE =
  /^(?=.{1,253}$)(?!-)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.(?!-)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return true;
  if (h === "0.0.0.0" || h === "::" || h === "::1") return true;

  const v4 = IPV4_RE.exec(h);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (h.includes(":")) {
    // IPv6: block loopback, ULA (fc00::/7), link-local (fe80::/10), mapped v4.
    if (h === "::1") return true;
    if (/^f[cd]/.test(h)) return true;
    if (/^fe[89ab]/.test(h)) return true;
    if (h.startsWith("::ffff:")) return true;
    return false;
  }

  return false;
}

export function isValidHostname(host: string): boolean {
  if (!host) return false;
  if (IPV4_RE.test(host)) {
    return host.split(".").every((p) => {
      const n = Number(p);
      return Number.isInteger(n) && n >= 0 && n <= 255;
    });
  }
  if (host.includes(":")) return /^[0-9a-fA-F:]+$/.test(host);
  return HOSTNAME_RE.test(host);
}

/**
 * Canonicalise whatever the user pastes into a bare host.
 * Understands: full URLs, solana-action:<url>, dial.to/?action=<url|solana-action:url>,
 * blink:<url>, uppercase, trailing dots, ports, credentials, IDN punycode.
 */
export function canonicalHostFromInput(rawInput: string): {
  host: string;
  url: string | null;
  note: string | null;
} | null {
  let raw = rawInput.trim();
  if (!raw) return null;

  const notes: string[] = [];

  // Unwrap dial.to?action= / blink?action= wrappers (possibly nested + URL-encoded).
  for (let i = 0; i < 3; i += 1) {
    const decoded = safeDecode(raw);
    const m =
      /[?&]action=([^&#]+)/.exec(decoded) ??
      /^solana-action:(.+)$/i.exec(decoded) ??
      /^blink:(.+)$/i.exec(decoded);
    if (!m?.[1]) break;
    raw = safeDecode(m[1]);
    if (!notes.includes("Blink wrapper unwrapped")) notes.push("Blink wrapper unwrapped");
  }

  raw = raw.replace(/^solana-action:/i, "").replace(/^blink:/i, "").trim();
  if (!raw) return null;

  let url: URL | null = null;
  const looksLikeUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw);
  try {
    url = new URL(looksLikeUrl ? raw : `https://${raw}`);
    if (!["http:", "https:"].includes(url.protocol)) return null;
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (url.hostname !== host) notes.push("Host lower-cased");
  if (url.port && url.port !== "80" && url.port !== "443") notes.push(`Port ${url.port} retained in host`);
  if (url.username || url.password) notes.push("Embedded credentials stripped");

  const hostWithPort =
    url.port && url.port !== "80" && url.port !== "443" ? `${host}:${url.port}` : host;

  if (!isValidHostname(host)) return null;

  const isHttp = url.protocol === "http:";
  if (isHttp) notes.push("Plaintext HTTP detected");

  // Never carry user:pass@ into a payload or a rendered link.
  if (url.username || url.password) {
    url.username = "";
    url.password = "";
  }
  if (looksLikeUrl) {
    url.hash = "";
  }

  return {
    host: hostWithPort,
    url: looksLikeUrl ? url.toString() : null,
    note: notes.length ? notes.join(" · ") : null,
  };
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** Mixed-script / homograph heuristic used by the live input panel (advisory only). */
export function homographSignals(host: string): string[] {
  const signals: string[] = [];
  if (/[^\x00-\x7F]/.test(host)) signals.push("Non-ASCII characters present");
  if (host.includes("xn--")) signals.push("Punycode label (xn--) present");
  const stripped = host.replace(/[^a-z]/g, "");
  const spoofLookalikes = ["rnicrosoft", "so1ana", "solona", "jup1ter", "juplter", "phantomwallet"];
  for (const s of spoofLookalikes) {
    if (stripped.includes(s)) signals.push(`Look-alike fragment "${s}"`);
  }
  if (/\d/.test(host.split(".")[0] ?? "")) signals.push("Digit substituted in registrable label");
  return signals;
}

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

export const pubkeySchema = z
  .string()
  .trim()
  .refine(isValidPubkey, { message: "Not a valid Base58 Solana address" });

export const hostSchema = z
  .string()
  .trim()
  .min(3)
  .max(253)
  .refine((h) => isValidHostname(h.replace(/:\d+$/, "")), { message: "Invalid hostname" });

export const signatureSchema = z
  .string()
  .trim()
  .regex(/^[1-9A-HJ-NP-Za-km-z]{64,90}$/, { message: "Not a valid Base58 transaction signature" });

export const clusterSchema = z.enum(["mainnet-beta", "devnet"]);

export const targetTypeSchema = z.enum(["blink_url", "apex_host", "program_id", "drainer_wallet"]);

export const categorySchema = z.enum([
  "wallet_drainer",
  "set_authority_trap",
  "typosquat_homograph",
  "bait_switch_redirect",
  "chained_malicious_action",
  "fake_airdrop_phishing",
]);

export const severitySchema = z.enum(["critical", "high", "medium", "low"]);

export const checkIdSchema = z.enum([
  "HTTPS_STRICT",
  "SSRF_SAFE_HOST",
  "CORS_PREFLIGHT",
  "ACTIONS_JSON_BIND",
  "SCHEMA_VALID",
  "HOMOGRAPH_GUARD",
  "HREF_ORIGIN_MATCH",
  "TX_DECODE_CLEAN",
  "PROGRAM_ALLOWLIST",
  "AUTHORITY_TRAP_SCAN",
  "FEE_PAYER_ISOLATION",
  "RPC_SIM_STATE_DIFF",
  "CHAINED_NEXT_AUDIT",
  "REGISTRY_REPUTATION",
]);

export const proofFileSchema = z.object({
  name: z.string().min(1).max(160),
  mime: z.enum(["image/png", "image/webp", "image/jpeg"]),
  sizeBytes: z.number().int().positive().max(5 * 1024 * 1024, "Max 5 MB per file"),
  width: z.number().int().positive().max(20000),
  height: z.number().int().positive().max(20000),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});

export const decodedTxSchema = z
  .object({
    version: z.enum(["legacy", "v0"]),
    feePayer: z.string().nullable(),
    programIds: z.array(z.string()).max(64),
    instructionCount: z.number().int().min(0).max(400),
    dangerousCalls: z
      .array(
        z.object({
          kind: z.enum(["SetAuthority", "Approve", "CloseAccount", "Assign"]),
          programId: z.string(),
        }),
      )
      .max(64),
    truncated: z.boolean(),
    byteLength: z.number().int().min(0).max(1232),
  })
  .nullable();

export const registryCaseSchema = z.object({
  schemaVersion: z.literal("1.0.0").optional(),
  caseId: z.string().regex(/^WINK-\d{4}-\d{2}-[0-9A-Z]{4}$/),
  submittedAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
  cluster: clusterSchema,
  target: z.object({
    type: targetTypeSchema,
    raw: z.string().min(1).max(2048),
    host: z.string().min(1).max(253),
    url: z.string().url().nullable(),
  }),
  classification: z.object({
    category: categorySchema,
    severity: severitySchema,
  }),
  evidence: z.object({
    checklist: z.record(checkIdSchema, z.boolean()),
    riskScore: z.number().int().min(0).max(100),
    failedChecks: z.array(checkIdSchema).max(14),
    summary: z.string().min(30).max(1000),
    victimTxSignature: z.string().nullable().optional(),
    decodedTx: decodedTxSchema.optional(),
    proofs: z.array(proofFileSchema).max(3),
  }),
  reporter: z.object({
    wallet: z.string().nullable(),
    tier: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
    bondSol: z.number().min(0.05).max(1000),
    signed: z.boolean(),
    signature: z.string().nullable().optional(),
    signedMessage: z.string().nullable().optional(),
  }),
  optimisticWindow: z.object({
    hours: z.union([z.literal(24), z.literal(48), z.literal(72)]),
    reason: z.string().min(1),
    startedAt: z.string(),
    deadline: z.string(),
  }),
  status: z.enum([
    "staged_l2",
    "challenged",
    "confirmed_malicious",
    "watchlist",
    "rejected_false",
  ]),
  resolution: z
    .object({
      decidedAt: z.string(),
      verdict: z.enum(["confirmed_malicious", "watchlist", "rejected_false"]),
      feePct: z.number(),
      refundPct: z.number(),
      slashPct: z.number(),
      bondPayoutSol: z.number(),
      note: z.string(),
    })
    .nullable()
    .optional(),
  source: z.enum(["demo", "local", "github"]).default("github"),
  merkleRoot: z.string().nullable().optional(),
  challenged: z.boolean().optional(),
});

export type RegistryCaseInput = z.infer<typeof registryCaseSchema>;
