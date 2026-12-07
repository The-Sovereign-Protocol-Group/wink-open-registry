"use client";

import { DEMO_CASES, DEMO_EPOCH_REWARDS } from "@/lib/demo-cases";
import { cn, timeAgo, truncateMiddle } from "@/lib/cn";
import { EPOCH_DAYS, TIERS } from "@/lib/constants";
import { SEVERITY_WEIGHT } from "@/lib/score";
import { scanAccount } from "@/lib/scan";
import type { RegistryCase } from "@/lib/types";
import { Badge, CopyButton, Dot, Modal, Mono, SectionLabel, VisionBadge } from "@/components/ui";
import {
  ArrowUpRight,
  Award,
  CalendarClock,
  Crown,
  ExternalLink,
  Gift,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export function EpochsClient({ cases }: { cases: RegistryCase[] }) {
  // Start at 0 and only tick after mount so SSR and hydration agree.
  const [now, setNow] = useState(0);
  const [claimOpen, setClaimOpen] = useState(false);
  const [selected, setSelected] = useState<(typeof DEMO_EPOCH_REWARDS)[number] | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Epoch counts down to the first day of next calendar month.
  const epochEnd = useMemo(() => {
    const d = new Date(now || Date.UTC(2026, 0, 1));
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 0, 0, 0)).getTime();
  }, [now]);

  const remaining = now ? Math.max(0, epochEnd - now) : 0;
  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);

  const confirmed = cases.filter((c) => c.status === "confirmed_malicious");

  const leaderboard = useMemo(() => {
    const byWallet = new Map<string, { wallet: string; cases: number; points: number; tier: 0 | 1 | 2 | 3 }>();
    for (const c of confirmed) {
      const wallet = c.reporter.wallet;
      if (!wallet) continue;
      const weight = SEVERITY_WEIGHT[c.classification.severity] * (TIERS.find((t) => t.tier === c.reporter.tier)?.winkMultiplier ?? 1);
      const prev = byWallet.get(wallet);
      byWallet.set(wallet, {
        wallet,
        cases: (prev?.cases ?? 0) + 1,
        points: Math.round((prev?.points ?? 0) + weight * 100),
        tier: c.reporter.tier,
      });
    }
    const rows = [...byWallet.values()].sort((a, b) => b.points - a.points);
    return rows.length ? rows : DEMO_EPOCH_REWARDS.map((r) => ({ wallet: r.wallet, cases: r.confirmedCases, points: r.weightedPoints, tier: r.tier }));
  }, [confirmed]);

  return (
    <div className="space-y-5" data-tour="epochs">
      {/* Vision banner */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#8B5CF6]/28 bg-[#8B5CF6]/[0.07] px-4 py-3">
        <VisionBadge />
        <p className="text-[11px] leading-relaxed text-slate-300">
          <span className="font-semibold text-[#C4B5FD]">Nothing on this page is live yet.</span> No
          distributor program is deployed and no $WINK token exists on mainnet. These numbers simulate what
          the monthly epoch would pay once the escrow PDA and Merkle distributor ship.
        </p>
      </div>

      {/* Countdown */}
      <section className="card-glass relative overflow-hidden p-5">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[#8B5CF6]/15 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C4B5FD]">
              <CalendarClock size={11} /> Epoch #1 · live countdown
            </p>
            <div className="tabular mt-2 flex items-end gap-2">
              {[
                { v: now ? days : 0, l: "days" },
                { v: hours, l: "hrs" },
                { v: minutes, l: "min" },
                { v: seconds, l: "sec" },
              ].map((u, i) => (
                <div key={u.l} className="flex items-end gap-2">
                  <div className="text-center">
                    <p className="text-2xl font-bold leading-none text-white sm:text-3xl">
                      {String(u.v).padStart(2, "0")}
                    </p>
                    <p className="mt-1 text-[8.5px] uppercase tracking-[0.14em] text-slate-500">{u.l}</p>
                  </div>
                  {i < 3 ? <span className="pb-4 text-lg text-slate-700">:</span> : null}
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-slate-400">
              <span className="text-slate-200">1 Epoch = 1 Calendar Month</span> ({EPOCH_DAYS} days). Claims
              close 30 days after the root is published.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2">
              <p className="text-[9px] uppercase tracking-wider text-slate-500">Confirmed reports</p>
              <p className="tabular mt-0.5 text-lg font-bold text-white">{confirmed.length}</p>
            </div>
            <div className="rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2">
              <p className="text-[9px] uppercase tracking-wider text-slate-500">Simulated pool</p>
              <p className="tabular mt-0.5 text-lg font-bold text-white">
                {DEMO_EPOCH_REWARDS.reduce((s, r) => s + r.winkAmount, 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tier progression */}
      <section>
        <div className="flex flex-wrap items-center gap-2">
          <SectionLabel>Soulbound badge tiers</SectionLabel>
          <Badge tone="violet">Token-2022 · NonTransferable</Badge>
        </div>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[620px] border-separate border-spacing-0 text-left">
            <thead>
              <tr className="text-[9px] uppercase tracking-[0.14em] text-slate-600">
                <th className="pb-2 pl-3 font-medium">Tier</th>
                <th className="pb-2 font-medium">Badge</th>
                <th className="pb-2 font-medium">Inspection fee / refund</th>
                <th className="pb-2 font-medium">$WINK weight</th>
                <th className="pb-2 pr-3 font-medium">Qualifies at</th>
              </tr>
            </thead>
            <tbody>
              {TIERS.map((t) => (
                <tr key={t.tier} className="group">
                  <td className="rounded-l-lg border-y border-l border-white/8 bg-white/[0.02] py-2.5 pl-3 group-hover:bg-white/[0.04]">
                    <span className="tabular text-[11px] font-bold text-[#22D3EE]">T{t.tier}</span>
                  </td>
                  <td className="border-y border-white/8 bg-white/[0.02] py-2.5 group-hover:bg-white/[0.04]">
                    <span className="text-[11.5px] font-semibold text-white">{t.name}</span>
                  </td>
                  <td className="tabular border-y border-white/8 bg-white/[0.02] py-2.5 text-[11px] text-slate-300 group-hover:bg-white/[0.04]">
                    {t.feePct}% / {t.refundPct}%
                  </td>
                  <td className="tabular border-y border-white/8 bg-white/[0.02] py-2.5 text-[11px] text-[#14F195] group-hover:bg-white/[0.04]">
                    {t.winkMultiplier}×
                  </td>
                  <td className="rounded-r-lg border-y border-r border-white/8 bg-white/[0.02] py-2.5 pr-3 text-[10.5px] text-slate-400 group-hover:bg-white/[0.04]">
                    {t.tier === 0
                      ? "Any new reporter"
                      : t.tier === 1
                        ? `${t.tier * 3} confirmed reports, 0 slashes`
                        : t.tier === 2
                          ? `${t.tier * 6} confirmed reports, ≤1 slash`
                          : `${t.tier * 8}+ confirmed, guardian-vouched`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Formula + leaderboard */}
      <div className="grid gap-3 lg:grid-cols-[1fr_1.3fr]">
        <section className="card-glass p-4">
          <SectionLabel>Severity weighting formula</SectionLabel>
          <pre className="tabular mt-2 overflow-x-auto rounded-lg border border-white/10 bg-[#05080f] px-3 py-2.5 text-[10px] leading-relaxed text-slate-300">
{`points = Σ ( severityWeight × tierMultiplier × 100 )
wink   = points × poolShare(epoch)
pool   = baseIssuance + slashedBondPool`}
          </pre>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {Object.entries(SEVERITY_WEIGHT).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded border border-white/8 bg-white/[0.02] px-2 py-1">
                <span className="text-[10px] capitalize text-slate-400">{k}</span>
                <span className="tabular text-[10px] text-[#14F195]">×{v.toFixed(1)}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Slashed bonds from false reports flow back into the reporter pool — griefing subsidises honest
            inspection.
          </p>
        </section>

        <section className="card-glass p-4">
          <div className="flex items-center gap-2">
            <SectionLabel>Hunter leaderboard</SectionLabel>
            <Badge tone="slate">placeholder</Badge>
            <span className="ml-auto flex items-center gap-1 text-[9.5px] text-slate-500">
              <Dot tone="emerald" /> current epoch
            </span>
          </div>
          <ul className="mt-2 space-y-1.5">
            {leaderboard.slice(0, 5).map((row, i) => (
              <li key={row.wallet} className="flex items-center gap-2.5 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2">
                <span
                  className={cn(
                    "tabular grid size-5 shrink-0 place-items-center rounded text-[9px] font-bold",
                    i === 0
                      ? "bg-[#F59E0B]/20 text-[#F59E0B]"
                      : i === 1
                        ? "bg-slate-400/15 text-slate-300"
                        : i === 2
                          ? "bg-[#8B5CF6]/20 text-[#C4B5FD]"
                          : "bg-white/[0.06] text-slate-500",
                  )}
                >
                  {i + 1}
                </span>
                <a
                  href={scanAccount(row.wallet, "mainnet-beta")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tabular min-w-0 flex-1 truncate text-[10.5px] text-slate-300 hover:text-white"
                >
                  {truncateMiddle(row.wallet, 8, 6)}
                </a>
                <Badge tone="violet">T{row.tier}</Badge>
                <span className="tabular w-12 shrink-0 text-right text-[10px] text-slate-400">{row.cases} cases</span>
                <span className="tabular w-14 shrink-0 text-right text-[10.5px] font-semibold text-[#14F195]">
                  {row.points.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Claim drawer */}
      <section className="card-glass p-4">
        <div className="flex flex-wrap items-center gap-2">
          <SectionLabel>Simulated Merkle claim</SectionLabel>
          <VisionBadge />
          <span className="ml-auto text-[9.5px] text-slate-500">
            epoch root published {timeAgo(new Date(now - 18 * 86_400_000).toISOString())}
          </span>
        </div>
        <div className="mt-2 space-y-1.5">
          {DEMO_EPOCH_REWARDS.map((r) => (
            <button
              key={r.wallet}
              type="button"
              onClick={() => {
                setSelected(r);
                setClaimOpen(true);
              }}
              className="focus-ring flex w-full flex-wrap items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2 text-left transition hover:border-[#8B5CF6]/35 hover:bg-white/[0.05]"
            >
              <Gift size={13} className="shrink-0 text-[#C4B5FD]" />
              <span className="tabular min-w-0 flex-1 truncate text-[10.5px] text-slate-300">
                {truncateMiddle(r.wallet, 9, 7)}
              </span>
              <Badge tone="violet">T{r.tier}</Badge>
              <span className="tabular text-[10px] text-slate-500">{r.confirmedCases} confirmed</span>
              <span className="tabular text-[11px] font-semibold text-[#14F195]">
                {r.winkAmount.toLocaleString()} $WINK
              </span>
              <ArrowUpRight size={11} className="shrink-0 text-slate-600" />
            </button>
          ))}
        </div>
        <p className="mt-2 text-[9.5px] leading-relaxed text-slate-600">
          In the live design each claimant pays their own gas and ATA rent, and a single Merkle proof
          releases all epoch rewards plus any bond refunds in one transaction.
        </p>
      </section>

      <ClaimModal
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        reward={selected}
        cases={DEMO_CASES}
      />
    </div>
  );
}

function ClaimModal({
  open,
  onClose,
  reward,
  cases,
}: {
  open: boolean;
  onClose: () => void;
  reward: (typeof DEMO_EPOCH_REWARDS)[number] | null;
  cases: RegistryCase[];
}) {
  if (!reward) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Epoch claim preview"
      subtitle={`${reward.epoch} · simulated distributor`}
      size="md"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-[#8B5CF6]/28 bg-[#8B5CF6]/[0.07] p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-[#C4B5FD]">
            <Sparkles size={12} /> Simulated L2 / Escrow Preview — No Mainnet Claim Available Yet
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-2">
          {[
            { l: "Wallet", v: truncateMiddle(reward.wallet, 8, 6) },
            { l: "Badge tier", v: `Tier ${reward.tier}` },
            { l: "Confirmed cases", v: String(reward.confirmedCases) },
            { l: "Weighted points", v: reward.weightedPoints.toLocaleString() },
            { l: "$WINK claimable", v: `${reward.winkAmount.toLocaleString()} $WINK` },
            { l: "Merkle proof", v: `${Math.max(1, Math.ceil(Math.log2(4)))} siblings` },
          ].map((row) => (
            <div key={row.l} className="rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2">
              <p className="text-[9px] uppercase tracking-wider text-slate-500">{row.l}</p>
              <p className="tabular mt-0.5 truncate text-[11px] font-semibold text-slate-100">{row.v}</p>
            </div>
          ))}
        </dl>

        <div>
          <p className="text-[9.5px] uppercase tracking-wider text-slate-500">epoch merkle root</p>
          <div className="mt-1 flex items-center gap-2">
            <Mono className="min-w-0 flex-1 break-all text-[9.5px] text-slate-300">{reward.merkleRoot}</Mono>
            <CopyButton value={reward.merkleRoot} label="Copy" />
          </div>
        </div>

        <div>
          <p className="text-[9.5px] uppercase tracking-wider text-slate-500">included cases</p>
          <ul className="mt-1 space-y-1">
            {cases
              .filter((c) => c.status === "confirmed_malicious")
              .slice(0, 4)
              .map((c) => (
                <li key={c.caseId} className="tabular flex items-center gap-2 rounded bg-white/[0.03] px-2 py-1 text-[9.5px] text-slate-400">
                  <Trophy size={9} className="shrink-0 text-[#F59E0B]" />
                  <span className="truncate">{c.caseId}</span>
                  <span className="ml-auto shrink-0 uppercase text-slate-600">{c.classification.severity}</span>
                </li>
              ))}
            {cases.filter((c) => c.status === "confirmed_malicious").length === 0 ? (
              <li className="text-[10px] text-slate-500">No confirmed cases in this browser yet.</li>
            ) : null}
          </ul>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={scanAccount(reward.wallet, "mainnet-beta")}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-[#14F195]/30 bg-[#14F195]/10 px-3 py-2 text-[11px] text-[#14F195] hover:bg-[#14F195]/20"
          >
            Sovereign Scan receipt <ExternalLink size={11} />
          </a>
          <a
            href="https://github.com/The-Sovereign-Protocol-Group/wink-open-registry"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-2 text-[11px] text-slate-300 hover:bg-white/10"
          >
            <Award size={11} /> Distributor spec <ExternalLink size={10} />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring ml-auto rounded-lg border border-white/12 px-3 py-2 text-[11px] text-slate-300 hover:bg-white/10"
          >
            Close
          </button>
        </div>
        <p className="text-[9.5px] leading-relaxed text-slate-600">
          <Crown size={9} className="mr-1 inline" /> No transaction is constructed on this screen. The live
          claim will build a single distributor instruction verified against the anchored root.
        </p>
      </div>
    </Modal>
  );
}
