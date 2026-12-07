import { scoreChecklist } from "./score";
import type { CheckId, RegistryCase } from "./types";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

function evidenceFromFailed(failed: CheckId[]) {
  const checklist = checklistFromFailed(failed);
  const result = scoreChecklist(checklist);
  return {
    checklist,
    riskScore: result.score,
    failedChecks: result.failedChecks,
  };
}

function checklistFromFailed(failed: CheckId[]): Record<CheckId, boolean> {
  const all: CheckId[] = [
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
  ];
  return all.reduce(
    (acc, id) => ({ ...acc, [id]: !failed.includes(id) }),
    {} as Record<CheckId, boolean>,
  );
}

const DEMO_SIGNATURE =
  "4hXk2LmQ9pRt7VbN3sYwZ8cDfG1jHnP5qTuW6eRaS2yUiO4kLm9XbV3cN7qZ1tR5pY8wEj2sF6hK0aD3gMbLnQ"; // DEMO ONLY

/**
 * DEMO / PREVIEW fixtures. Every case carries source: "demo" so the UI can tag
 * it. These are synthetic — no real victim wallet is referenced.
 */
export const DEMO_CASES: RegistryCase[] = [
  {
    caseId: "WINK-2025-11-7K2Q",
    submittedAt: hoursAgo(6),
    cluster: "mainnet-beta",
    target: {
      type: "blink_url",
      raw: "https://blink-rewards-claim.vercel.app/api/actions/claim",
      host: "blink-rewards-claim.vercel.app",
      url: "https://blink-rewards-claim.vercel.app/api/actions/claim",
    },
    classification: { category: "fake_airdrop_phishing", severity: "high" },
    evidence: {
      ...evidenceFromFailed(["AUTHORITY_TRAP_SCAN", "PROGRAM_ALLOWLIST", "RPC_SIM_STATE_DIFF", "REGISTRY_REPUTATION",]),
      summary:
        "Claim button requests an Approve delegate of 100% of the wallet's WINK SPL balance to an unknown key. Simulation shows an unrequested outflow and the origin is not on the registry.",
      victimTxSignature: null,
      proofs: [],
    },
    reporter: { wallet: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", tier: 2, bondSol: 0.25, signed: true, signature: DEMO_SIGNATURE, signedMessage: `wink-report:${"WINK-2025-11-7K2Q"}:sha256:demo-preview` },
    optimisticWindow: {
      hours: 48,
      reason: "48h standard — phishing / spoofed host requires owner response time.",
      startedAt: hoursAgo(6),
      deadline: hoursFromNow(42),
    },
    status: "staged_l2",
    resolution: null,
    source: "demo",
  },
  {
    caseId: "WINK-2025-11-3M8T",
    submittedAt: hoursAgo(19),
    cluster: "mainnet-beta",
    target: {
      type: "apex_host",
      raw: "https://jup.ag.airdrop-claim.xyz",
      host: "jup.ag.airdrop-claim.xyz",
      url: "https://jup.ag.airdrop-claim.xyz",
    },
    classification: { category: "typosquat_homograph", severity: "high" },
    evidence: {
      ...evidenceFromFailed(["HOMOGRAPH_GUARD", "HREF_ORIGIN_MATCH", "REGISTRY_REPUTATION"]),
      summary:
        "Registrable domain is airdrop-claim.xyz with the Jupiter brand smuggled into the subdomain. Icon is hotlinked from jup.ag to inherit visual trust while every href leaves to the attacker origin.",
      proofs: [],
    },
    reporter: { wallet: "EbNpPE574TXYdwExiCayrhWekNntx6dCTsNSWHgPDyaA", tier: 3, bondSol: 1, signed: true, signature: DEMO_SIGNATURE, signedMessage: `wink-report:${"WINK-2025-11-3M8T"}:sha256:demo-preview` },
    optimisticWindow: {
      hours: 48,
      reason: "48h standard — phishing / spoofed host requires owner response time.",
      startedAt: hoursAgo(19),
      deadline: hoursFromNow(29),
    },
    status: "challenged",
    challenged: true,
    resolution: null,
    source: "demo",
  },
  {
    caseId: "WINK-2025-10-9F4D",
    submittedAt: hoursAgo(96),
    cluster: "mainnet-beta",
    target: {
      type: "blink_url",
      raw: "https://so1ana-actions-rewards.xyz/api/action",
      host: "so1ana-actions-rewards.xyz",
      url: "https://so1ana-actions-rewards.xyz/api/action",
    },
    classification: { category: "wallet_drainer", severity: "critical" },
    evidence: {
      ...evidenceFromFailed(["HOMOGRAPH_GUARD", "AUTHORITY_TRAP_SCAN", "PROGRAM_ALLOWLIST", "RPC_SIM_STATE_DIFF", "REGISTRY_REPUTATION",]),
      summary:
        "Digit-substituted look-alike of a trusted host. POST payload contains a full SPL transfer plus CloseAccount of the victim ATA. Reference victim signature captured.",
      victimTxSignature:
        "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW",
      proofs: [],
    },
    reporter: { wallet: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM", tier: 1, bondSol: 0.5, signed: true, signature: DEMO_SIGNATURE, signedMessage: `wink-report:${"WINK-2025-10-9F4D"}:sha256:demo-preview` },
    optimisticWindow: {
      hours: 24,
      reason: "24h fast-track — critical drainer with a reference victim transaction signature.",
      startedAt: hoursAgo(96),
      deadline: hoursAgo(72),
    },
    status: "confirmed_malicious",
    merkleRoot: "0x9c1f4a7b2e8d3f5061b4a9c7de82f31045b6c9a1e7d248fb63c0a9154d7e2b8c",
    resolution: {
      decidedAt: hoursAgo(72),
      verdict: "confirmed_malicious",
      feePct: 20,
      refundPct: 80,
      slashPct: 0,
      bondPayoutSol: 0.4,
      note: "Window expired with no owner appeal. Batched into L1 Merkle root epoch #1.",
    },
    source: "demo",
  },
  {
    caseId: "WINK-2025-10-2C6P",
    submittedAt: hoursAgo(64),
    cluster: "mainnet-beta",
    target: {
      type: "apex_host",
      raw: "https://app-phantom-verify.top",
      host: "app-phantom-verify.top",
      url: "https://app-phantom-verify.top",
    },
    classification: { category: "set_authority_trap", severity: "critical" },
    evidence: {
      ...evidenceFromFailed(["AUTHORITY_TRAP_SCAN", "PROGRAM_ALLOWLIST", "TX_DECODE_CLEAN"]),
      summary:
        "Serialized payload invokes SPL Token SetAuthority transferring the mint authority of the victim token to an attacker-controlled key. Owner never responded inside the 72h window.",
      proofs: [],
    },
    reporter: { wallet: "6QWeT6FpAnHtb1XDh2J8sJZLc4mK9vTn8sUqZ5xDxPGP", tier: 0, bondSol: 0.05, signed: false, signature: null, signedMessage: null },
    optimisticWindow: {
      hours: 72,
      reason: "72h extended — previously trusted / high-traffic domain.",
      startedAt: hoursAgo(64),
      deadline: hoursFromNow(8),
    },
    status: "confirmed_malicious",
    merkleRoot: "0x9c1f4a7b2e8d3f5061b4a9c7de82f31045b6c9a1e7d248fb63c0a9154d7e2b8c",
    resolution: {
      decidedAt: hoursAgo(8),
      verdict: "confirmed_malicious",
      feePct: 25,
      refundPct: 75,
      slashPct: 0,
      bondPayoutSol: 0.0375,
      note: "Confirmed by two independent Gold Guardians during the extended window.",
    },
    source: "demo",
  },
  {
    caseId: "WINK-2025-10-8R1V",
    submittedAt: hoursAgo(30),
    cluster: "devnet",
    target: {
      type: "program_id",
      raw: "Dshrt9sXk5Q7pXy2nKfV9T4mQjL3wB8eC6rNz1aYqTuB",
      host: "Dshrt9sXk5Q7pXy2nKfV9T4mQjL3wB8eC6rNz1aYqTuB",
      url: null,
    },
    classification: { category: "chained_malicious_action", severity: "medium" },
    evidence: {
      ...evidenceFromFailed(["CHAINED_NEXT_AUDIT"]),
      summary:
        "First instruction is clean but the next-action link escapes to an unvetted origin that re-requests signing. Reported as a chained-action risk rather than a direct drainer.",
      proofs: [],
    },
    reporter: { wallet: "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T", tier: 2, bondSol: 0.15, signed: true, signature: DEMO_SIGNATURE, signedMessage: `wink-report:${"WINK-2025-10-8R1V"}:sha256:demo-preview` },
    optimisticWindow: {
      hours: 48,
      reason: "48h standard — default optimistic window for unproven classification.",
      startedAt: hoursAgo(30),
      deadline: hoursFromNow(18),
    },
    status: "staged_l2",
    resolution: null,
    source: "demo",
  },
  {
    caseId: "WINK-2025-10-6B0N",
    submittedAt: hoursAgo(120),
    cluster: "mainnet-beta",
    target: {
      type: "apex_host",
      raw: "https://not-a-drainer.example.com",
      host: "not-a-drainer.example.com",
      url: "https://not-a-drainer.example.com",
    },
    classification: { category: "wallet_drainer", severity: "high" },
    evidence: {
      ...evidenceFromFailed([]),
      summary:
        "Report claimed a drainer but the re-inspection passed all 14 points, the simulation showed no outflow and the owner produced a counter-bond with a signed attestation.",
      proofs: [],
    },
    reporter: { wallet: "Aq5Z7uXb6zWvV4eRk3pN9cT2yF8mH1jLsD6gB0nQ4rTz", tier: 0, bondSol: 0.1, signed: true, signature: DEMO_SIGNATURE, signedMessage: `wink-report:${"WINK-2025-10-6B0N"}:sha256:demo-preview` },
    optimisticWindow: {
      hours: 48,
      reason: "48h standard — phishing / spoofed host requires owner response time.",
      startedAt: hoursAgo(120),
      deadline: hoursAgo(72),
    },
    status: "rejected_false",
    resolution: {
      decidedAt: hoursAgo(70),
      verdict: "rejected_false",
      feePct: 0,
      refundPct: 25,
      slashPct: 75,
      bondPayoutSol: 0.025,
      note: "Griefing report. 75% of the bond slashed to the anti-griefing pool.",
    },
    source: "demo",
  },
];

export const DEMO_EPOCH_REWARDS = [
  { epoch: "Epoch #1 · Oct 2025", wallet: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM", tier: 1 as const, confirmedCases: 6, weightedPoints: 1240, winkAmount: 1550, merkleRoot: "0x9c1f4a7b2e8d3f5061b4a9c7de82f31045b6c9a1e7d248fb63c0a9154d7e2b8c" },
  { epoch: "Epoch #1 · Oct 2025", wallet: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", tier: 2 as const, confirmedCases: 4, weightedPoints: 980, winkAmount: 1568, merkleRoot: "0x9c1f4a7b2e8d3f5061b4a9c7de82f31045b6c9a1e7d248fb63c0a9154d7e2b8c" },
  { epoch: "Epoch #1 · Oct 2025", wallet: "EbNpPE574TXYdwExiCayrhWekNntx6dCTsNSWHgPDyaA", tier: 3 as const, confirmedCases: 9, weightedPoints: 2110, winkAmount: 4642, merkleRoot: "0x9c1f4a7b2e8d3f5061b4a9c7de82f31045b6c9a1e7d248fb63c0a9154d7e2b8c" },
  { epoch: "Epoch #1 · Oct 2025", wallet: "6QWeT6FpAnHtb1XDh2J8sJZLc4mK9vTn8sUqZ5xDxPGP", tier: 0 as const, confirmedCases: 1, weightedPoints: 300, winkAmount: 300, merkleRoot: "0x9c1f4a7b2e8d3f5061b4a9c7de82f31045b6c9a1e7d248fb63c0a9154d7e2b8c" },
];
