import type {
  CaseStatus,
  Check,
  Cluster,
  Layer,
  Severity,
  TargetType,
  ThreatCategory,
  Tier0to3,
  VerdictBand,
} from "./types";

export type Tier = Tier0to3;

export type TierSpec = {
  tier: 0 | 1 | 2 | 3;
  name: string;
  badge: string;
  feePct: number;
  refundPct: number;
  winkMultiplier: number;
};

/** Tier 0 → 3 inspection economics. Fee is the retained inspection cut on a confirmed-malicious verdict. */
export const TIERS: TierSpec[] = [
  { tier: 0, name: "Scout", badge: "Tier 0 · Scout", feePct: 25, refundPct: 75, winkMultiplier: 1.0 },
  { tier: 1, name: "Bronze Watcher", badge: "Tier 1 · Bronze Watcher", feePct: 20, refundPct: 80, winkMultiplier: 1.25 },
  { tier: 2, name: "Silver Sentinel", badge: "Tier 2 · Silver Sentinel", feePct: 15, refundPct: 85, winkMultiplier: 1.6 },
  { tier: 3, name: "Gold Guardian", badge: "Tier 3 · Gold Guardian", feePct: 10, refundPct: 90, winkMultiplier: 2.2 },
];

export const MIN_BOND_SOL = 0.05;

/** Outcome matrix applied to the reporter bond. */
export const OUTCOMES = {
  confirmed: { refundPct: "75–90", feePct: "10–25", label: "Confirmed Malicious" },
  inconclusive: { refundPct: 60, feePct: 40, label: "Watchlist / Inconclusive" },
  falseReport: { refundPct: 25, slashPct: 75, label: "False / Spam / Griefing" },
} as const;

export const LAYERS: Layer[] = [
  {
    id: "A",
    title: "Layer A — Transport & Spec",
    subtitle: "Is the endpoint reachable, canonical and spec-compliant?",
    maxPoints: 25,
  },
  {
    id: "B",
    title: "Layer B — Metadata & Anti-Spoofing",
    subtitle: "Does the announced identity match where the user actually lands?",
    maxPoints: 15,
  },
  {
    id: "C",
    title: "Layer C — TX Payload Forensics",
    subtitle: "What can the transaction actually do to the signer's wallet?",
    maxPoints: 35,
  },
  {
    id: "D",
    title: "Layer D — Simulation & Reputation",
    subtitle: "Simulated state diff, chained actions and registry history.",
    maxPoints: 25,
  },
];

export const CHECKS: Check[] = [
  {
    id: "HTTPS_STRICT",
    layer: "A",
    label: "HTTPS_STRICT",
    points: 8,
    help: "Action URL resolves over TLS with a valid chain; no plaintext http:// hop.",
    failHint: "Endpoint serves or redirects over plaintext HTTP.",
  },
  {
    id: "SSRF_SAFE_HOST",
    layer: "A",
    label: "SSRF_SAFE_HOST",
    points: 7,
    help: "Host is public — not loopback, RFC1918, link-local, CGNAT or IPv6 ULA.",
    failHint: "Host resolves into a private / reserved address range.",
  },
  {
    id: "CORS_PREFLIGHT",
    layer: "A",
    label: "CORS_PREFLIGHT",
    points: 5,
    help: "OPTIONS preflight returns sane ACAO headers without wildcard credential leaks.",
    failHint: "Preflight missing or echoes wildcard origin with credentials.",
  },
  {
    id: "ACTIONS_JSON_BIND",
    layer: "A",
    label: "ACTIONS_JSON_BIND",
    points: 5,
    help: "actions.json binds the URL path to the same origin that serves the Action API.",
    failHint: "actions.json rules redirect to a third-party origin.",
  },
  {
    id: "SCHEMA_VALID",
    layer: "B",
    label: "SCHEMA_VALID",
    points: 5,
    help: "Response validates against the Solana Actions schema (type, title, links).",
    failHint: "Malformed action payload / missing required fields.",
  },
  {
    id: "HOMOGRAPH_GUARD",
    layer: "B",
    label: "HOMOGRAPH_GUARD",
    points: 6,
    help: "Host contains no mixed-script, punycode or Cyrillic look-alike characters.",
    failHint: "Mixed-script or punycode spoof of a trusted brand.",
  },
  {
    id: "HREF_ORIGIN_MATCH",
    layer: "B",
    label: "HREF_ORIGIN_MATCH",
    points: 4,
    help: "Every icon / href origin matches the declared Action origin.",
    failHint: "Icon or href served from a different origin than the Action.",
  },
  {
    id: "TX_DECODE_CLEAN",
    layer: "C",
    label: "TX_DECODE_CLEAN",
    points: 7,
    help: "Serialized transaction decodes cleanly with no unknown trailing bytes.",
    failHint: "Payload is malformed, padded, or fails deserialization.",
  },
  {
    id: "PROGRAM_ALLOWLIST",
    layer: "C",
    label: "PROGRAM_ALLOWLIST",
    points: 10,
    help: "Every invoked program is on the vetted program allowlist.",
    failHint: "Instruction invokes an unvetted program outside the allowlist.",
  },
  {
    id: "AUTHORITY_TRAP_SCAN",
    layer: "C",
    label: "AUTHORITY_TRAP_SCAN",
    points: 12,
    help: "No SetAuthority / Approve / CloseAccount / Assign primitives targeting the signer.",
    failHint: "Payload contains an authority delegation trap.",
  },
  {
    id: "FEE_PAYER_ISOLATION",
    layer: "C",
    label: "FEE_PAYER_ISOLATION",
    points: 6,
    help: "Fee payer is the reporting signer — not a covert third party.",
    failHint: "A different account pays fees to mask the real party.",
  },
  {
    id: "RPC_SIM_STATE_DIFF",
    layer: "D",
    label: "RPC_SIM_STATE_DIFF",
    points: 12,
    help: "simulateTransaction shows zero unexpected token/lamport outflows.",
    failHint: "Simulation shows unrequested balance drain.",
  },
  {
    id: "CHAINED_NEXT_AUDIT",
    layer: "D",
    label: "CHAINED_NEXT_AUDIT",
    points: 5,
    help: "Any next-action chain re-validates the same origin and program set.",
    failHint: "Chained next action escapes the vetted origin.",
  },
  {
    id: "REGISTRY_REPUTATION",
    layer: "D",
    label: "REGISTRY_REPUTATION",
    points: 8,
    help: "Host has clean history in the registry (no prior jail or unresolved strikes).",
    failHint: "Host already appears on the watchlist or jail list.",
  },
];

export const CHECKS_BY_LAYER: Record<"A" | "B" | "C" | "D", Check[]> = {
  A: CHECKS.filter((c) => c.layer === "A"),
  B: CHECKS.filter((c) => c.layer === "B"),
  C: CHECKS.filter((c) => c.layer === "C"),
  D: CHECKS.filter((c) => c.layer === "D"),
};

/** Total points must be exactly 100. Verified at module load in dev. */
export const MAX_SCORE = CHECKS.reduce((sum, c) => sum + c.points, 0);

export const VERDICT_BANDS: VerdictBand[] = [
  { key: "safe", label: "Safe", min: 85, max: 100, tone: "emerald", blurb: "All critical gates passed. Cleared for allowlisting." },
  { key: "caution", label: "Caution", min: 60, max: 84, tone: "emerald", blurb: "Mostly healthy with non-critical gaps. Monitor." },
  { key: "watchlist", label: "Watchlist", min: 30, max: 59, tone: "amber", blurb: "Meaningful risk signals. Soft-quarantine and re-inspect." },
  { key: "jailed", label: "Jailed", min: 0, max: 29, tone: "rose", blurb: "Critical failures. Immediate hard block." },
];

export function verdictForScore(score: number): VerdictBand {
  const found = VERDICT_BANDS.find((b) => score >= b.min && score <= b.max);
  return found ?? VERDICT_BANDS[VERDICT_BANDS.length - 1]!;
}

export const TARGET_TYPES: {
  value: TargetType;
  label: string;
  hint: string;
  placeholder: string;
}[] = [
  {
    value: "blink_url",
    label: "Solana Action / Blink URL",
    hint: "dial.to/?action=… and solana-action: prefixes are unwrapped automatically.",
    placeholder: "https://dial.to/?action=solana-action:https://example.com/api/action",
  },
  {
    value: "apex_host",
    label: "Apex Domain / Host",
    hint: "Normalised to lowercase punycode-free host, no path or query.",
    placeholder: "example-drainer.com",
  },
  {
    value: "program_id",
    label: "Program ID",
    hint: "Base58 program address, 32–44 chars.",
    placeholder: "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4",
  },
  {
    value: "drainer_wallet",
    label: "Recipient / Drainer Wallet",
    hint: "Base58 recipient or drainer account, 32–44 chars.",
    placeholder: "EbNpPE574TXYdwExiCayrhWekNntx6dCTsNSWHgPDyaA",
  },
];

export const CATEGORIES: { value: ThreatCategory; label: string; blurb: string }[] = [
  { value: "wallet_drainer", label: "Wallet Drainer", blurb: "Signs a transfer that empties SPL / SOL balances." },
  { value: "set_authority_trap", label: "SetAuthority / Delegate Trap", blurb: "Transfers token mint or freeze authority to the attacker." },
  { value: "typosquat_homograph", label: "Typosquat / Homograph Spoof", blurb: "Look-alike host impersonating a trusted brand." },
  { value: "bait_switch_redirect", label: "Bait-and-Switch POST Redirect", blurb: "Safe GET preview, malicious POST payload." },
  { value: "chained_malicious_action", label: "Malicious Chained Action", blurb: "Next-action chain escapes to an unvetted origin." },
  { value: "fake_airdrop_phishing", label: "Fake Airdrop / Phishing", blurb: "Claims need a signature that grants spending rights." },
];

export const SEVERITIES: { value: Severity; label: string; tone: string }[] = [
  { value: "critical", label: "Critical", tone: "rose" },
  { value: "high", label: "High", tone: "amber" },
  { value: "medium", label: "Medium", tone: "violet" },
  { value: "low", label: "Low", tone: "cyan" },
];

export const STATUS_META: Record<
  CaseStatus,
  { label: string; tone: string; short: string }
> = {
  staged_l2: { label: "Staged L2 (In Window)", tone: "cyan", short: "STAGED" },
  challenged: { label: "Challenged", tone: "violet", short: "CHALLENGED" },
  confirmed_malicious: { label: "Confirmed Malicious (Jailed)", tone: "rose", short: "JAILED" },
  watchlist: { label: "Watchlist", tone: "amber", short: "WATCHLIST" },
  rejected_false: { label: "Rejected (False)", tone: "slate", short: "REJECTED" },
};

export const CLUSTERS: Cluster[] = ["mainnet-beta", "devnet"];

export const TONE_CLASSES: Record<string, string> = {
  emerald: "text-[#14F195] border-[#14F195]/30 bg-[#14F195]/10",
  amber: "text-[#F59E0B] border-[#F59E0B]/30 bg-[#F59E0B]/10",
  violet: "text-[#8B5CF6] border-[#8B5CF6]/30 bg-[#8B5CF6]/10",
  rose: "text-[#F43F5E] border-[#F43F5E]/30 bg-[#F43F5E]/10",
  cyan: "text-[#00F0FF] border-[#00F0FF]/30 bg-[#00F0FF]/10",
  slate: "text-slate-300 border-white/15 bg-white/5",
};

export const BRAND_QUOTE =
  "A blink is closing and opening both eyes (an automatic reflex), while a wink is closing and opening just one eye (on purpose to send a signal).";

export const TIP_ADDRESS = "EbNpPE574TXYdwExiCayrhWekNntx6dCTsNSWHgPDyaA";
export const GITHUB_REPO = "The-Sovereign-Protocol-Group/wink-open-registry";
export const GITHUB_ISSUE_URL = `https://github.com/${GITHUB_REPO}/issues/new`;
export const SOVEREIGN_SCAN = "https://tspsp.vercel.app/scanner";
export const EPOCH_DAYS = 30;
