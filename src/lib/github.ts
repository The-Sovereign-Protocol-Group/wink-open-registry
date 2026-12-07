import type { RegistryHost, RegistrySnapshot } from "./types";

/**
 * Zero-database GitOps reads.
 *
 * Server-side we fetch the canonical snapshots straight from raw.githubusercontent.
 * If the network is unavailable (local dev, rate-limit, airgap) we fall back to
 * the bundled DEMO snapshot and tag every record with source: "demo" so the UI
 * can label it honestly.
 */

const RAW_BASE = "https://raw.githubusercontent.com/The-Sovereign-Protocol-Group/wink-open-registry/main";

type FetchResult<T> = { data: T; live: boolean; error: string | null };

async function fetchJson<T>(path: string, timeoutMs = 4000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${RAW_BASE}/${path}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 120 },
    });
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
  const live = await fetchJson<RegistrySnapshot>("registry.json");
  if (live && Array.isArray(live.trusted) && Array.isArray(live.malicious)) {
    return { data: live, live: true, error: null };
  }
  return {
    data: demoRegistrySnapshot(),
    live: false,
    error: "GitHub registry.json unreachable — showing bundled DEMO / PREVIEW snapshot.",
  };
}

/** Directory listing via the public GitHub contents API (optional, best-effort). */
export async function listCaseFiles(kind: "pending" | "finalized"): Promise<string[] | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(
      `https://api.github.com/repos/The-Sovereign-Protocol-Group/wink-open-registry/contents/cases/${kind}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/vnd.github+json" },
        next: { revalidate: 300 },
      },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { name?: string }[];
    if (!Array.isArray(json)) return null;
    return json.map((f) => f.name ?? "").filter((n) => n.endsWith(".json"));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadCaseFile<T>(kind: "pending" | "finalized", name: string): Promise<T | null> {
  if (!/^[A-Za-z0-9._-]+\.json$/.test(name)) return null;
  return fetchJson<T>(`cases/${kind}/${name}`);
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
