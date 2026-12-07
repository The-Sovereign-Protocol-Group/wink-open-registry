"use client";

import { cn, timeAgo } from "@/lib/cn";
import type { RegistryHost, RegistrySnapshot } from "@/lib/types";
import { verifyHostInTree, buildMerkleTree, type MerkleProof } from "@/lib/merkle";
import { Badge, Button, CopyButton, Dot, InfoTip, LiveBadge, Mono, SectionLabel, VisionBadge } from "@/components/ui";
import {
  CheckCircle2,
  ExternalLink,
  Fingerprint,
  LockKeyhole,
  Search,
  ShieldAlert,
  ShieldX,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type TabKey = "all" | "trusted" | "watchlist" | "malicious";

const TABS: { key: TabKey; label: string; tone: string; icon: typeof LockKeyhole }[] = [
  { key: "all", label: "All hosts", tone: "cyan", icon: Fingerprint },
  { key: "trusted", label: "Trusted (allowlist)", tone: "emerald", icon: LockKeyhole },
  { key: "watchlist", label: "Watchlist", tone: "amber", icon: ShieldAlert },
  { key: "malicious", label: "Malicious (Jailed)", tone: "rose", icon: ShieldX },
];

export function RegistryClient({
  snapshot,
  live,
}: {
  snapshot: RegistrySnapshot;
  live: boolean;
}) {
  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [verifierOpen, setVerifierOpen] = useState(false);

  const all = useMemo<RegistryHost[]>(
    () => [...snapshot.trusted, ...snapshot.watchlist, ...snapshot.malicious],
    [snapshot],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = tab === "all" ? all : all.filter((h) => h.status === tab);
    if (!q) return base;
    return base.filter(
      (h) =>
        h.host.toLowerCase().includes(q) ||
        h.name.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q) ||
        (h.caseId ?? "").toLowerCase().includes(q),
    );
  }, [all, tab, query]);

  const dialect = useMemo(
    () => ({
      rules: [
        {
          pathPattern: "/**",
          apiPath: "/**",
          trusted: snapshot.trusted.map((h) => h.host),
          watchlist: snapshot.watchlist.map((h) => h.host),
          blocked: snapshot.malicious.map((h) => h.host),
        },
      ],
    }),
    [snapshot],
  );

  return (
    <div className="space-y-4" data-tour="registry">
      {/* Status strip */}
      <div className="card-glass flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <LiveBadge />
        <Badge tone={live ? "emerald" : "amber"}>
          {live ? "source: GitHub registry.json" : "source: DEMO / PREVIEW snapshot"}
        </Badge>
        <span className="tabular text-[10.5px] text-slate-500">
          registry {snapshot.version} · updated {timeAgo(snapshot.updatedAt)}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <CopyButton value={JSON.stringify(dialect, null, 2)} label="Copy dialect JSON" />
          <a
            href="/registry.json"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] text-slate-300 hover:bg-white/10"
          >
            registry.json <ExternalLink size={9} />
          </a>
          <a
            href="/api/registry"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] text-slate-300 hover:bg-white/10"
          >
            /api/registry <ExternalLink size={9} />
          </a>
        </div>
      </div>

      {/* Counters */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { key: "trusted", label: "Trusted", value: snapshot.trusted.length, tone: "emerald" as const, icon: LockKeyhole },
          { key: "watchlist", label: "Watchlist", value: snapshot.watchlist.length, tone: "amber" as const, icon: ShieldAlert },
          { key: "malicious", label: "Jailed", value: snapshot.malicious.length, tone: "rose" as const, icon: ShieldX },
        ].map((s) => (
          <div key={s.key} className="card-glass px-3 py-2.5">
            <div className="flex items-center gap-1.5">
              <s.icon size={11} className="text-slate-500" />
              <p className="text-[9.5px] uppercase tracking-[0.14em] text-slate-500">{s.label}</p>
            </div>
            <p className="tabular mt-1 text-xl font-bold text-white">{s.value}</p>
            <span
              className={cn(
                "mt-0.5 block h-0.5 w-8 rounded-full",
                s.tone === "emerald" ? "bg-[#14F195]" : s.tone === "amber" ? "bg-[#F59E0B]" : "bg-[#F43F5E]",
              )}
            />
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const active = tab === t.key;
            const n =
              t.key === "all"
                ? all.length
                : all.filter((h) => h.status === t.key).length;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                aria-pressed={active}
                className={cn(
                  "focus-ring inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition",
                  active
                    ? "border-[#00F0FF]/45 bg-[#00F0FF]/12 text-[#22D3EE]"
                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07]",
                )}
              >
                <t.icon size={11} /> {t.label}
                <span className="tabular rounded bg-white/[0.07] px-1 text-[9px] text-slate-500">{n}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#05080f]/80 px-2.5 py-1.5 sm:ml-auto sm:w-64">
          <Search size={13} className="shrink-0 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 120))}
            placeholder="Filter hosts…"
            aria-label="Filter registry hosts"
            className="tabular min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-slate-600"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card-glass overflow-hidden">
        <div className="hidden grid-cols-[minmax(0,2fr)_1fr_1fr_auto] gap-3 border-b border-white/10 px-4 py-2 text-[9px] uppercase tracking-[0.14em] text-slate-600 md:grid">
          <span>Host</span>
          <span>Status</span>
          <span>Category / scope</span>
          <span />
        </div>
        <ul className="divide-y divide-white/6">
          {rows.map((h) => (
            <li key={`${h.status}-${h.host}`} className="grid grid-cols-1 gap-1.5 px-4 py-3 transition hover:bg-white/[0.03] md:grid-cols-[minmax(0,2fr)_1fr_1fr_auto] md:items-center md:gap-3">
              <div className="min-w-0">
                <p className="tabular truncate text-[12px] font-semibold text-white" title={h.host}>
                  {h.host}
                </p>
                <p className="truncate text-[10.5px] text-slate-400">{h.name}</p>
                <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed text-slate-500">{h.notes}</p>
              </div>
              <div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider",
                    h.status === "trusted"
                      ? "border-[#14F195]/30 bg-[#14F195]/10 text-[#14F195]"
                      : h.status === "watchlist"
                        ? "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]"
                        : "border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#FB7185]",
                  )}
                >
                  <Dot tone={h.status === "trusted" ? "emerald" : h.status === "watchlist" ? "amber" : "rose"} />
                  {h.status}
                </span>
                {h.caseId ? (
                  <Link
                    href="/queue"
                    className="tabular mt-1 block truncate text-[9px] text-[#22D3EE] hover:underline"
                  >
                    {h.caseId}
                  </Link>
                ) : null}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[10.5px] text-slate-300">{h.category}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {h.scope.map((s) => (
                    <span key={s} className="tabular rounded bg-white/[0.06] px-1 text-[8.5px] text-slate-400">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex justify-end md:pl-2">
                <CopyButton value={h.host} label="Copy" />
              </div>
            </li>
          ))}
          {rows.length === 0 ? (
            <li className="px-4 py-10 text-center text-[11px] text-slate-500">No hosts match this filter.</li>
          ) : null}
        </ul>
      </div>

      {/* Merkle verifier */}
      <section className="card-glass p-4">
        <div className="flex flex-wrap items-center gap-2">
          <SectionLabel>L1 Merkle proof verifier</SectionLabel>
          <VisionBadge />
          <InfoTip text="The registry snapshot is committed as a Merkle tree. A verifier only needs the root (32 bytes) plus a logarithmic proof path — the same routine the on-chain program runs." />
          <Button
            variant="secondary"
            onClick={() => setVerifierOpen((v) => !v)}
            className="ml-auto px-3 py-1.5 text-[11px]"
          >
            {verifierOpen ? "Hide verifier" : "Open verifier"}
          </Button>
        </div>

        {verifierOpen ? <MerkleVerifier snapshot={snapshot} /> : (
          <p className="mt-2 text-[10.5px] leading-relaxed text-slate-500">
            Preview widget: <Mono className="text-slate-400">verify(host, proof, merkleRoot)</Mono> computed
            entirely in your browser over the current snapshot. No RPC call, no gas.
          </p>
        )}
      </section>
    </div>
  );
}

function MerkleVerifier({ snapshot }: { snapshot: RegistrySnapshot }) {
  const [host, setHost] = useState(snapshot.malicious[0]?.host ?? snapshot.trusted[0]?.host ?? "");
  const [result, setResult] = useState<{
    ok: boolean;
    proof: MerkleProof | null;
    root: string;
    leafValue: string;
    size: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [rootPreview, setRootPreview] = useState<string | null>(null);

  const allHosts = useMemo(
    () => [...snapshot.trusted, ...snapshot.watchlist, ...snapshot.malicious],
    [snapshot],
  );

  const run = async () => {
    setBusy(true);
    const target = allHosts.find((h) => h.host === host);
    if (!target) {
      setResult(null);
      setBusy(false);
      return;
    }
    const res = await verifyHostInTree(allHosts, target.host, target.status, target.caseId);
    setResult(res);
    setBusy(false);
  };

  const previewRoot = async () => {
    const tree = await buildMerkleTree(
      allHosts.map((h) => `${h.host}:${h.status}:${h.caseId ?? "-"}`),
    );
    setRootPreview(tree.root);
  };

  return (
    <div className="mt-3 space-y-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <select
          value={host}
          onChange={(e) => {
            setHost(e.target.value);
            setResult(null);
          }}
          aria-label="Select host to verify"
          className="tabular focus-ring rounded-lg border border-white/12 bg-[#05080f] px-2.5 py-2 text-[11px] text-white"
        >
          {allHosts.map((h) => (
            <option key={`${h.status}-${h.host}`} value={h.host}>
              {h.host} — {h.status}
            </option>
          ))}
        </select>
        <Button onClick={() => void run()} loading={busy} className="px-3 py-2 text-[11px]">
          Verify proof
        </Button>
        <Button variant="secondary" onClick={() => void previewRoot()} className="px-3 py-2 text-[11px]">
          Compute root
        </Button>
      </div>

      {rootPreview ? (
        <div className="rounded-lg border border-[#8B5CF6]/25 bg-[#8B5CF6]/[0.07] px-3 py-2">
          <p className="text-[9.5px] uppercase tracking-wider text-[#C4B5FD]">merkleRoot (32 bytes)</p>
          <p className="tabular mt-0.5 break-all text-[10px] text-slate-300">{rootPreview}</p>
        </div>
      ) : null}

      {result ? (
        <div
          className={cn(
            "rounded-xl border p-3",
            result.ok
              ? "border-[#14F195]/30 bg-[#14F195]/[0.06]"
              : "border-[#F43F5E]/30 bg-[#F43F5E]/[0.06]",
          )}
        >
          <p
            className={cn(
              "flex items-center gap-1.5 text-[11.5px] font-semibold",
              result.ok ? "text-[#14F195]" : "text-[#FB7185]",
            )}
          >
            {result.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
            {result.ok
              ? `Proof verified — ${result.size} leaves`
              : result.proof
                ? "Proof failed to verify"
                : "Host is not present in this snapshot"}
          </p>
          {result.proof ? (
            <div className="mt-2 space-y-1.5">
              <div>
                <p className="text-[9px] uppercase tracking-wider text-slate-500">leaf</p>
                <p className="tabular break-all text-[9.5px] text-slate-300">{result.leafValue}</p>
              </div>
              <div>
                <p className="text-[9px] uppercase tracking-wider text-slate-500">
                  proof path ({result.proof.siblings.length} siblings)
                </p>
                <ol className="mt-0.5 space-y-0.5">
                  {result.proof.siblings.map((s, i) => (
                    <li key={`${s.hash}-${i}`} className="tabular flex gap-2 text-[9px] text-slate-400">
                      <span className="shrink-0 text-slate-600">{s.position}</span>
                      <span className="break-all">{s.hash.slice(0, 40)}…</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <p className="text-[9px] uppercase tracking-wider text-slate-500">root</p>
                <p className="tabular break-all text-[9.5px] text-slate-300">{result.root}</p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="text-[9.5px] leading-relaxed text-slate-600">
        Simulation only. In production the root is anchored by a single Solana transaction per batch and
        the client verifies it against the on-chain account, not against local state.
      </p>
    </div>
  );
}
