import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { RegistryHost, RegistrySnapshot } from "./types";

/**
 * Zero-database GitOps reads.
 *
 * IMPORTANT: this repository is private, so `raw.githubusercontent.com` returns
 * 404 for it without a token. The registry is therefore read straight off disk
 * from the checked-out repo — the same files a contributor edits in a PR. That
 * works identically in local dev, in CI and on Vercel (see
 * `outputFileTracingIncludes` in next.config.ts).
 *
 * Set WINK_REGISTRY_REMOTE=1 to opt into an HTTP source instead (only useful
 * for a public mirror, or when WINK_GITHUB_TOKEN is present).
 * Set WINK_FORCE_DEMO=1 to always serve the bundled DEMO / PREVIEW snapshot.
 */

const REPO_ROOT = process.cwd();
const REPO_SLUG = "The-Sovereign-Protocol-Group/wink-open-registry";

type FetchResult<T> = { data: T; live: boolean; error: string | null };

function readRepoJson<T>(relativePath: string): T | null {
  // Never allow path traversal out of the repo root.
  if (relativePath.includes("..")) return null;
  const full = join(REPO_ROOT, relativePath);
  if (!existsSync(full)) return null;
  try {
    return JSON.parse(readFileSync(full, "utf8")) as T;
  } catch {
    return null;
  }
}

async function fetchRemote<T>(relativePath: string, timeoutMs = 4000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const token = process.env.WINK_GITHUB_TOKEN;
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/${REPO_SLUG}/main/${relativePath}`,
      {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        next: { revalidate: 120 },
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadRegistrySnapshot(): Promise<FetchResult<RegistrySnapshot>> {
  if (process.env.WINK_FORCE_DEMO === "1") {
    return {
      data: demoRegistrySnapshot(),
      live: false,
      error: "WINK_FORCE_DEMO=1 — serving the bundled DEMO / PREVIEW snapshot.",
    };
  }

  if (process.env.WINK_REGISTRY_REMOTE === "1") {
    const remote = await fetchRemote<RegistrySnapshot>("registry.json");
    if (remote && Array.isArray(remote.trusted) && Array.isArray(remote.malicious)) {
      return { data: remote, live: true, error: null };
    }
  }

  const local = readRepoJson<RegistrySnapshot>("registry.json");
  if (local && Array.isArray(local.trusted) && Array.isArray(local.malicious)) {
    return { data: local, live: true, error: null };
  }

  return {
    data: demoRegistrySnapshot(),
    live: false,
    error: "registry.json not found in the repo checkout — showing bundled DEMO / PREVIEW snapshot.",
  };
}

const SAFE_CASE_FILE = /^[A-Za-z0-9._-]+\.json$/;

/** Directory listing for cases/{pending,finalized}. */
export async function listCaseFiles(kind: "pending" | "finalized"): Promise<string[] | null> {
  const dir = join(REPO_ROOT, "cases", kind);
  if (!existsSync(dir)) return null;
  try {
    return readdirSync(dir)
      .filter((f) => SAFE_CASE_FILE.test(f) && !f.startsWith("."))
      .sort();
  } catch {
    return null;
  }
}

export async function loadCaseFile<T>(
  kind: "pending" | "finalized",
  name: string,
): Promise<T | null> {
  if (!SAFE_CASE_FILE.test(name)) return null;
  return readRepoJson<T>(join("cases", kind, name));
}

const DEMO_UPDATED_AT = "2025-11-24T09:12:00.000Z";

export function demoRegistrySnapshot(): RegistrySnapshot {
  const trusted: RegistryHost[] = [
    { host: "sovereign-predict.vercel.app", name: "Sovereign Predict", status: "trusted", category: "Prediction Markets", scope: ["actions", "websites"], notes: "Official dual-engine LMSR binary & attention perpetuals terminal." },
    { host: "tsp-sp.vercel.app", name: "Sovereign Predict (Hackathon)", status: "trusted", category: "Prediction Markets", scope: ["actions", "websites"], notes: "Hackathon deployment hosting pm-AMM devnet Actions." },
    { host: "tspsp.vercel.app", name: "Sovereign Predict (Mirror)", status: "trusted", category: "Prediction Markets", scope: ["actions", "websites"], notes: "Official mirror domain for Sovereign Predict." },
    { host: "sovereign-screener.vercel.app", name: "Sovereign Screener", status: "trusted", category: "Analytics", scope: ["actions", "websites"], notes: "Narrative velocity & wallet cluster intelligence." },
    { host: "sovereign-blinks.vercel.app", name: "Sovereign Blinks", status: "trusted", category: "Infrastructure", scope: ["actions", "websites", "interstitials"], notes: "Self-hosted Solana Actions renderer, validator and open registry." },
    { host: "worker.jup.ag", name: "Jupiter Actions", status: "trusted", category: "DeFi / Swap", scope: ["actions"], notes: "Jupiter swap Solana Actions API." },
    { host: "jup.ag", name: "Jupiter Exchange", status: "trusted", category: "DeFi / Swap", scope: ["websites"], notes: "Solana swap aggregator." },
    { host: "solana.tensor.trade", name: "Tensor", status: "trusted", category: "NFT Marketplace", scope: ["actions", "websites"], notes: "Solana NFT marketplace Actions." },
    { host: "app.sanctum.so", name: "Sanctum", status: "trusted", category: "Liquid Staking", scope: ["actions", "websites"], notes: "LST staking & swap Actions." },
    { host: "blink.hel.io", name: "Helio Pay", status: "trusted", category: "Payments", scope: ["actions"], notes: "Solana checkout Blink API." },
    { host: "actions.meteora.ag", name: "Meteora", status: "trusted", category: "DeFi / Liquidity", scope: ["actions"], notes: "Dynamic liquidity pool Actions." },
  ];

  const watchlist: RegistryHost[] = [
    { host: "blink-rewards-claim.vercel.app", name: "Unverified Airdrop Claim", status: "watchlist", category: "Fake Airdrop / Phishing", scope: ["actions"], notes: "DEMO — claim flow requests token delegation to a new authority.", caseId: "WINK-2025-11-7K2Q" },
    { host: "jup.ag.airdrop-claim.xyz", name: "Look-alike Subdomain", status: "watchlist", category: "Typosquat / Homograph Spoof", scope: ["actions", "websites"], notes: "DEMO — brand token appended as a subdomain suffix.", caseId: "WINK-2025-11-3M8T" },
  ];

  const malicious: RegistryHost[] = [
    { host: "blink-drainer-example.invalid", name: "Blocked Example Entry", status: "malicious", category: "Security Test", scope: ["actions", "websites"], notes: "Reserved RFC-2606 .invalid host demonstrating the hard-block UI state." },
    { host: "so1ana-actions-rewards.xyz", name: "Homograph Drainer", status: "malicious", category: "Wallet Drainer", scope: ["actions"], notes: "DEMO — POST payload transfers the full SPL balance of the signer.", caseId: "WINK-2025-10-9F4D" },
    { host: "app-phantom-verify.top", name: "Phantom Verify Spoof", status: "malicious", category: "SetAuthority / Delegate Trap", scope: ["actions", "websites"], notes: "DEMO — SetAuthority on the victim token account to an attacker key.", caseId: "WINK-2025-10-2C6P" },
  ];

  return { version: "v1.0.0", updatedAt: DEMO_UPDATED_AT, trusted, watchlist, malicious };
}
