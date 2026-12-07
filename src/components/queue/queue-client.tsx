"use client";

import { cn, formatCountdown, formatSol, timeAgo } from "@/lib/cn";
import { CATEGORIES, SEVERITIES, STATUS_META, TIERS, verdictForScore } from "@/lib/constants";
import type { CaseStatus, RegistryCase } from "@/lib/types";
import { useMergedCases, useCluster } from "@/store/use-cases";
import { Badge, Dot, LiveBadge, SectionLabel } from "@/components/ui";
import {
  ArrowUpRight,
  ChevronRight,
  Clock,
  Filter,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CaseDrawer } from "./case-drawer";
import { DisputeModal } from "./dispute-modal";

const FILTERS: { key: CaseStatus | "all"; label: string; short: string }[] = [
  { key: "all", label: "All", short: "All" },
  { key: "staged_l2", label: "Staged L2 (In Window)", short: "Staged" },
  { key: "challenged", label: "Challenged", short: "Challenged" },
  { key: "confirmed_malicious", label: "Confirmed Malicious (Jailed)", short: "Jailed" },
  { key: "watchlist", label: "Watchlist", short: "Watch" },
  { key: "rejected_false", label: "Rejected (False)", short: "Rejected" },
];

export function QueueClient() {
  const { cases, localCount, demoCount, githubCount, hydrated } = useMergedCases();
  const [cluster] = useCluster();
  const [filter, setFilter] = useState<CaseStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  // Render shells on the server, then reveal rows once mounted (localStorage is
  // the source of truth for staged cases, so this avoids a hydration mismatch).
  const [mounted, setMounted] = useState(false);
  const [disputeCase, setDisputeCase] = useState<RegistryCase | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // 1s ticker powers all countdowns.
  useEffect(() => {
    setMounted(true);
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases
      .filter((c) => (filter === "all" ? true : c.status === filter))
      .filter((c) => {
        if (!q) return true;
        return (
          c.target.host.toLowerCase().includes(q) ||
          c.caseId.toLowerCase().includes(q) ||
          (c.target.raw ?? "").toLowerCase().includes(q) ||
          (c.reporter.wallet ?? "").toLowerCase().includes(q) ||
          c.evidence.failedChecks.some((f) => f.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [cases, filter, query]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    map.set("all", cases.length);
    for (const c of cases) map.set(c.status, (map.get(c.status) ?? 0) + 1);
    return map;
  }, [cases]);

  const openCase = cases.find((c) => c.caseId === openId) ?? null;

  return (
    <div className="space-y-4" data-tour="queue">
      {/* Header strip */}
      <div className="card-glass flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <LiveBadge />
        <span className="text-[11px] text-slate-400">
          {mounted && hydrated ? `${cases.length} cases` : "loading…"} ·{" "}
          <span className="text-slate-300">{localCount} local</span> ·{" "}
          <span className="text-slate-500">{githubCount} GitHub</span> ·{" "}
          <span className="text-slate-600">{demoCount} demo fixtures</span>
        </span>
        <span className="tabular ml-auto flex items-center gap-1 text-[10px] text-slate-500">
          <Dot tone="emerald" /> countdown ticking live
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            const n = f.key === "all" ? cases.length : counts.get(f.key) ?? 0;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={active}
                className={cn(
                  "focus-ring inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition",
                  active
                    ? "border-[#00F0FF]/45 bg-[#00F0FF]/12 text-[#22D3EE]"
                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07]",
                )}
              >
                <span className="hidden sm:inline">{f.label}</span>
                <span className="sm:hidden">{f.short}</span>
                <span
                  className={cn(
                    "tabular rounded px-1 text-[9px]",
                    active ? "bg-[#00F0FF]/20 text-[#22D3EE]" : "bg-white/[0.07] text-slate-500",
                  )}
                >
                  {n}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#05080f]/80 px-2.5 py-1.5 lg:ml-auto lg:w-72">
          <Search size={13} className="shrink-0 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 120))}
            placeholder="Search host, caseId, program ID, wallet…"
            aria-label="Search cases"
            className="tabular min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-slate-600"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-slate-500 hover:text-white">
              <X size={12} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Table */}
      {!mounted || !hydrated ? (
        <div className="card-glass grid place-items-center gap-2 py-16 text-[11px] text-slate-500">
          <span className="size-4 animate-spin rounded-full border-2 border-white/20 border-t-[#00F0FF]" aria-hidden />
          Loading case queue from this browser and the GitHub registry…
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-glass grid place-items-center py-16 text-center">
          <Filter size={22} className="mb-2 text-slate-600" />
          <p className="text-[12px] text-slate-400">No cases match this filter.</p>
          <p className="mt-1 text-[10.5px] text-slate-600">
            Try clearing the search or switching to “All”.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Desktop header */}
          <div className="hidden grid-cols-[minmax(0,2.4fr)_repeat(4,minmax(0,1fr))_auto] gap-3 px-3 pb-1 text-[9px] uppercase tracking-[0.14em] text-slate-600 lg:grid">
            <span>Target / case</span>
            <span>Status</span>
            <span>Score</span>
            <span>Severity</span>
            <span>Challenge deadline</span>
            <span />
          </div>

          {filtered.map((c) => {
            const status = STATUS_META[c.status];
            const band = verdictForScore(c.evidence.riskScore);
            const severity = SEVERITIES.find((s) => s.value === c.classification.severity);
            const tier = TIERS.find((t) => t.tier === c.reporter.tier) ?? TIERS[0]!;
            const msLeft = new Date(c.optimisticWindow.deadline).getTime() - now;
            const countdown = formatCountdown(msLeft);
            const inWindow = c.status === "staged_l2" || c.status === "challenged";
            const category = CATEGORIES.find((x) => x.value === c.classification.category);

            return (
              <button
                key={c.caseId}
                type="button"
                onClick={() => setOpenId(c.caseId)}
                className="focus-ring group grid w-full grid-cols-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-3 text-left transition hover:border-white/20 hover:bg-white/[0.05] lg:grid-cols-[minmax(0,2.4fr)_repeat(4,minmax(0,1fr))_auto] lg:gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[12.5px] font-semibold text-white">{c.target.host}</span>
                    {c.source !== "github" ? (
                      <span className="tabular shrink-0 rounded bg-[#F59E0B]/15 px-1 text-[8px] uppercase tracking-wider text-[#F59E0B]">
                        demo
                      </span>
                    ) : null}
                  </div>
                  <p className="tabular mt-0.5 truncate text-[9.5px] text-slate-500">
                    {c.caseId} · {category?.label} · {timeAgo(c.submittedAt)}
                  </p>
                  {c.evidence.failedChecks.length ? (
                    <p className="tabular mt-1 truncate text-[9px] text-[#FB7185]/80">
                      fail: {c.evidence.failedChecks.slice(0, 3).join(" · ")}
                      {c.evidence.failedChecks.length > 3 ? ` +${c.evidence.failedChecks.length - 3}` : ""}
                    </p>
                  ) : (
                    <p className="mt-1 text-[9px] text-[#14F195]/80">all gates passed</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 lg:block">
                  <Badge tone={status.tone as "cyan"}>{status.short}</Badge>
                  <span className="tabular text-[9px] text-slate-500 lg:mt-1 lg:block">
                    {c.reporter.signed ? "signed" : "draft"}
                  </span>
                </div>

                <div className="flex items-center gap-2 lg:block">
                  <span
                    className={cn(
                      "tabular rounded px-1.5 py-0.5 text-[11px] font-bold",
                      band.tone === "rose"
                        ? "bg-[#F43F5E]/15 text-[#FB7185]"
                        : band.tone === "amber"
                          ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                          : "bg-[#14F195]/15 text-[#14F195]",
                    )}
                  >
                    {c.evidence.riskScore}
                  </span>
                  <span className="text-[9px] text-slate-500 lg:mt-1 lg:block">{band.label}</span>
                </div>

                <div>
                  <Badge tone={severity?.tone as "rose"}>{c.classification.severity}</Badge>
                  <span className="tabular mt-1 block text-[9px] text-slate-500">{tier.badge}</span>
                </div>

                <div>
                  {inWindow ? (
                    <span
                      className={cn(
                        "tabular flex items-center gap-1 text-[11px] font-semibold",
                        countdown.expired
                          ? "text-slate-500"
                          : countdown.urgent
                            ? "text-[#F59E0B]"
                            : "text-[#22D3EE]",
                      )}
                    >
                      <Clock size={10} className={countdown.urgent && !countdown.expired ? "animate-pulse" : ""} />
                      {countdown.text}
                    </span>
                  ) : (
                    <span className="tabular text-[10px] text-slate-500">
                      resolved {c.resolution ? timeAgo(c.resolution.decidedAt) : "—"}
                    </span>
                  )}
                  <span className="tabular mt-1 block text-[9px] text-slate-600">
                    {formatSol(c.reporter.bondSol)} bond
                  </span>
                </div>

                <div className="flex justify-end">
                  <ChevronRight size={15} className="text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-[#22D3EE]" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Drawer */}
      {openCase ? (
        <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label="Case inspector">
          <div className="absolute inset-0 bg-[#02040a]/80 backdrop-blur-sm" onClick={() => setOpenId(null)} aria-hidden />
          <div className="card-glass-strong absolute inset-y-0 right-0 w-full max-w-xl overflow-y-auto rounded-none border-y-0 border-r-0 sm:rounded-l-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-white/10 bg-[#04070E]/95 px-4 py-3 backdrop-blur">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Inspect case</p>
                <p className="tabular truncate text-[12px] font-semibold text-white">{openCase.caseId}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={`https://github.com/The-Sovereign-Protocol-Group/wink-open-registry/tree/main/cases`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-ring inline-flex items-center gap-1 rounded-md border border-white/12 px-2 py-1 text-[10px] text-slate-300 hover:bg-white/10"
                >
                  cases/ <ArrowUpRight size={9} />
                </a>
                <button
                  type="button"
                  onClick={() => setOpenId(null)}
                  aria-label="Close inspector"
                  className="focus-ring rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
            <div className="px-4 py-4">
              <CaseDrawer
                record={openCase}
                cluster={cluster}
                onDispute={(c) => setDisputeCase(c)}
              />
            </div>
          </div>
        </div>
      ) : null}

      <DisputeModal
        record={disputeCase}
        open={Boolean(disputeCase)}
        onClose={() => setDisputeCase(null)}
        local={disputeCase?.source === "local"}
      />

      <div className="card-glass px-4 py-3">
        <SectionLabel>How arbitration resolves a case</SectionLabel>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {[
            { t: "1 · Window runs", b: "Soft-quarantine is live immediately. Inspector re-checks from multiple regions to catch cloaking." },
            { t: "2 · Owner responds", b: "Counter-evidence plus a 1.5× counter-bond pauses verdicts and convenes three Gold Guardians." },
            { t: "3 · Batched to L1", b: "Unchallenged verdicts merge into one Merkle root. Only 32 bytes touch the chain per batch." },
          ].map((s) => (
            <div key={s.t} className="rounded-lg border border-white/8 bg-white/[0.02] p-2.5">
              <p className="tabular text-[10px] font-semibold text-[#22D3EE]">{s.t}</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">{s.b}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

