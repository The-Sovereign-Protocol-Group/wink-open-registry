"use client";

import { MIN_BOND_SOL, OUTCOMES, TIERS } from "@/lib/constants";
import { cn, formatSol } from "@/lib/cn";
import { assignWindow } from "@/lib/score";
import type { Severity, ThreatCategory } from "@/lib/types";
import { Badge, InfoTip, SectionLabel, VisionBadge } from "@/components/ui";
import { AlertOctagon, ArrowRight, CheckCircle2, Clock, Info, Layers } from "lucide-react";
import { useMemo, useState } from "react";

export type BondDraft = {
  tier: 0 | 1 | 2 | 3;
  bondSol: number;
  acknowledgeSlash: boolean;
};

export function StepBond({
  draft,
  onChange,
  category,
  severity,
  hasTxProof,
  previouslyTrusted,
  onNext,
  onBack,
}: {
  draft: BondDraft;
  onChange: (patch: Partial<BondDraft>) => void;
  category: ThreatCategory | null;
  severity: Severity;
  hasTxProof: boolean;
  previouslyTrusted: boolean;
  onNext: () => void;
  onBack: () => void;
}) {
  const [customBond, setCustomBond] = useState("");

  const tier = TIERS.find((t) => t.tier === draft.tier) ?? TIERS[0]!;

  const window = useMemo(
    () =>
      assignWindow({
        category: category ?? "wallet_drainer",
        severity,
        hasTxProof,
        previouslyTrusted,
      }),
    [category, severity, hasTxProof, previouslyTrusted],
  );

  const bond = Math.max(MIN_BOND_SOL, Number.isFinite(draft.bondSol) ? draft.bondSol : MIN_BOND_SOL);

  const confirmedRefund = (bond * tier.refundPct) / 100;
  const confirmedFee = bond - confirmedRefund;
  const inconclusiveRefund = (bond * OUTCOMES.inconclusive.refundPct) / 100;
  const inconclusiveFee = bond - inconclusiveRefund;
  const falseRefund = (bond * OUTCOMES.falseReport.refundPct) / 100;
  const falseSlash = bond - falseRefund;

  const rows = [
    {
      key: "confirmed",
      label: "Confirmed Malicious",
      tone: "emerald" as const,
      refund: confirmedRefund,
      fee: confirmedFee,
      pct: `${tier.refundPct}% refunded · ${tier.feePct}% inspection fee`,
      note: `Eligible for a monthly $WINK epoch reward at ${tier.winkMultiplier}× weight. Jail list entry is permanent and L1-anchored.`,
      icon: CheckCircle2,
    },
    {
      key: "inconclusive",
      label: "Watchlist / Inconclusive",
      tone: "amber" as const,
      refund: inconclusiveRefund,
      fee: inconclusiveFee,
      pct: "60% refunded · 40% review fee",
      note: "No strike against the reporter. The target is soft-quarantined until a second inspection resolves it.",
      icon: Info,
    },
    {
      key: "false",
      label: "False / Spam / Griefing",
      tone: "rose" as const,
      refund: falseRefund,
      fee: falseSlash,
      pct: "25% refunded · 75% slashed",
      note: "75% of the bond is slashed to the anti-griefing pool and paid to the defending domain owner. Requires the acknowledgement below.",
      icon: AlertOctagon,
    },
  ];

  const toneMap = {
    emerald: "border-[#14F195]/30 bg-[#14F195]/[0.05]",
    amber: "border-[#F59E0B]/30 bg-[#F59E0B]/[0.05]",
    rose: "border-[#F43F5E]/30 bg-[#F43F5E]/[0.05]",
  };

  const textMap = {
    emerald: "text-[#14F195]",
    amber: "text-[#F59E0B]",
    rose: "text-[#FB7185]",
  };

  return (
    <div className="space-y-7" data-tour="bond">
      <div className="flex items-start justify-between gap-3 rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/[0.06] p-3">
        <div className="flex items-start gap-2.5">
          <Info size={15} className="mt-0.5 shrink-0 text-[#C4B5FD]" />
          <p className="text-[11px] leading-relaxed text-slate-300">
            <span className="font-semibold text-[#C4B5FD]">Escrow is a simulated preview.</span>{" "}
            Today the bond amount is recorded in the case JSON and enforced socially by guardians. No
            mainnet transaction is charged, and no PDA is created.
          </p>
        </div>
        <VisionBadge className="hidden shrink-0 sm:inline-flex" />
      </div>

      {/* Tier selector */}
      <section>
        <div className="flex items-center gap-2">
          <SectionLabel step="3.1">Reporter badge tier</SectionLabel>
          <InfoTip text="Soulbound (Token-2022 NonTransferable) badge tiers are earned from a clean report history. Lower tiers pay a higher inspection fee but still keep most of the bond on confirmation." />
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((t) => {
            const active = draft.tier === t.tier;
            return (
              <button
                key={t.tier}
                type="button"
                onClick={() => onChange({ tier: t.tier })}
                aria-pressed={active}
                className={cn(
                  "focus-ring rounded-xl border p-3 text-left transition",
                  active
                    ? "border-[#14F195]/45 bg-[#14F195]/[0.07] shadow-[0_0_24px_-12px_rgba(20,241,149,0.8)]"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="tabular text-[10px] uppercase tracking-wider text-slate-500">
                    Tier {t.tier}
                  </span>
                  <span
                    className={cn(
                      "tabular rounded px-1.5 py-0.5 text-[9px] font-semibold",
                      active ? "bg-[#14F195]/20 text-[#14F195]" : "bg-white/[0.06] text-slate-400",
                    )}
                  >
                    {t.winkMultiplier}× $WINK
                  </span>
                </div>
                <p className={cn("mt-1 text-[12.5px] font-semibold", active ? "text-white" : "text-slate-200")}>
                  {t.name}
                </p>
                <p className="tabular mt-1 text-[10.5px] text-slate-400">
                  {t.feePct}% fee / {t.refundPct}% refund
                </p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${t.refundPct}%`,
                      background: "linear-gradient(90deg,#00F0FF,#14F195)",
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[10px] text-slate-500">
          Preview simulator — the tier you select is recorded for reference; real badge state is minted
          from confirmed-report history.
        </p>
      </section>

      {/* Bond amount */}
      <section>
        <div className="flex items-center justify-between gap-2">
          <SectionLabel step="3.2">SOL bond amount</SectionLabel>
          <span className="tabular text-[10px] text-slate-500">min {MIN_BOND_SOL} SOL</span>
        </div>

        <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="tabular text-3xl font-bold tracking-tight text-white">{formatSol(bond)}</p>
              <p className="tabular mt-0.5 text-[10px] text-slate-500">
                ≈ {bond.toFixed(3)} SOL locked for the challenge window
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {[0.05, 0.25, 0.5, 1, 2].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setCustomBond("");
                    onChange({ bondSol: v });
                  }}
                  className={cn(
                    "tabular focus-ring rounded-md border px-1.5 py-1 text-[10px] transition",
                    !customBond && draft.bondSol === v
                      ? "border-[#00F0FF]/50 bg-[#00F0FF]/15 text-[#22D3EE]"
                      : "border-white/10 text-slate-400 hover:bg-white/[0.07]",
                  )}
                >
                  {v}
                </button>
              ))}
              <input
                aria-label="Custom bond amount in SOL"
                inputMode="decimal"
                value={customBond}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9.]/g, "");
                  setCustomBond(raw);
                  const n = Number.parseFloat(raw);
                  if (Number.isFinite(n) && n > 0) onChange({ bondSol: Math.min(1000, n) });
                }}
                placeholder="custom"
                className="tabular focus-ring w-[68px] rounded-md border border-white/10 bg-transparent px-1.5 py-1 text-[10px] text-white placeholder:text-slate-600"
              />
            </div>
          </div>

          <input
            type="range"
            min={MIN_BOND_SOL}
            max={5}
            step={0.05}
            value={Math.min(5, bond)}
            onChange={(e) => {
              setCustomBond("");
              onChange({ bondSol: Number.parseFloat(e.target.value) });
            }}
            aria-label="Bond amount slider"
            className="mt-4 w-full"
          />
          <div className="tabular mt-1 flex justify-between text-[9px] text-slate-600">
            <span>0.05</span>
            <span>1</span>
            <span>2</span>
            <span>3</span>
            <span>4</span>
            <span>5</span>
          </div>
          {bond < MIN_BOND_SOL ? (
            <p className="mt-1 text-[10px] text-[#FB7185]">Bonds below 0.05 SOL are rejected by the schema.</p>
          ) : null}
        </div>
      </section>

      {/* Payout table */}
      <section>
        <SectionLabel step="3.3">Exact payout breakdown</SectionLabel>
        <div className="mt-2 space-y-2">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <div key={row.key} className={cn("rounded-xl border p-3", toneMap[row.tone])}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={cn("flex items-center gap-1.5 text-[12px] font-semibold", textMap[row.tone])}>
                    <Icon size={13} /> {row.label}
                  </p>
                  <p className="tabular text-[11px] text-slate-300">{row.pct}</p>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <div>
                    <p className="text-[9.5px] uppercase tracking-wider text-slate-500">Returned to you</p>
                    <p className={cn("tabular text-[13px] font-semibold", textMap[row.tone])}>
                      {formatSol(row.refund)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9.5px] uppercase tracking-wider text-slate-500">
                      {row.key === "false" ? "Slashed" : "Retained as fee"}
                    </p>
                    <p className="tabular text-[13px] font-semibold text-slate-300">{formatSol(row.fee)}</p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[9.5px] uppercase tracking-wider text-slate-500">Net position</p>
                    <p className="tabular text-[13px] font-semibold text-slate-200">
                      {formatSol(row.refund - (row.key === "false" ? 0 : bond) + bond - bond)} →{" "}
                      {row.refund >= bond ? `+${formatSol(row.refund)}` : `−${formatSol(bond - row.refund)}`}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-slate-400">{row.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Anti-griefing acknowledgement */}
      <label
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition",
          draft.acknowledgeSlash
            ? "border-[#14F195]/30 bg-[#14F195]/[0.05]"
            : "border-[#F43F5E]/30 bg-[#F43F5E]/[0.05]",
        )}
      >
        <input
          type="checkbox"
          checked={draft.acknowledgeSlash}
          onChange={(e) => onChange({ acknowledgeSlash: e.target.checked })}
          className="mt-0.5 size-4 shrink-0 accent-[#14F195]"
          required
        />
        <span className="text-[11px] leading-relaxed text-slate-300">
          <span className="font-semibold text-white">I acknowledge the anti-griefing slash rule.</span>{" "}
          If arbitration finds this report false, spam, or griefing, only{" "}
          <span className="text-[#FB7185]">25% of my {formatSol(bond)} bond</span> is returned and{" "}
          <span className="text-[#FB7185]">75% is slashed</span>. Mandatory.
        </span>
      </label>

      {/* Window */}
      <section>
        <div className="flex items-center gap-2">
          <SectionLabel step="3.4">Optimistic challenge window</SectionLabel>
          <InfoTip text="Fast-track 24h is reserved for critical drainers with a reference victim transaction. Extended 72h protects previously trusted, high-traffic domains that deserve owner response time." />
        </div>
        <div className="mt-2 rounded-xl border border-[#00F0FF]/25 bg-[#00F0FF]/[0.05] p-4">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-[#22D3EE]" />
            <span className="tabular text-2xl font-bold text-white">{window.hours}h</span>
            <Badge tone="cyan">
              {window.hours === 24 ? "Fast-track" : window.hours === 48 ? "Standard" : "Extended"}
            </Badge>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{window.reason}</p>
        </div>

        <div className="mt-3 rounded-xl border border-white/10 bg-[#05080f]/60 p-3">
          <p className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            <Layers size={11} /> Pipeline
          </p>
          <ol className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {[
              "Submit",
              "L2 Staging",
              `${window.hours}h Optimistic Window`,
              "Batched L1 Merkle Root",
              "Monthly Epoch Claim",
            ].map((label, i, arr) => (
              <li key={label} className="flex min-w-0 flex-1 items-center gap-2">
                <span className="tabular grid size-5 shrink-0 place-items-center rounded-full border border-[#00F0FF]/35 bg-[#00F0FF]/10 text-[9px] font-bold text-[#22D3EE]">
                  {i + 1}
                </span>
                <span className="min-w-0 text-[10.5px] leading-tight text-slate-300">{label}</span>
                {i < arr.length - 1 ? (
                  <ArrowRight size={11} className="hidden shrink-0 text-slate-600 sm:block" />
                ) : null}
              </li>
            ))}
          </ol>
          <p className="mt-2 border-t border-white/8 pt-2 text-[9.5px] text-slate-500">
            1 epoch = 1 calendar month. L1 batching and epoch claiming are simulated previews — no
            mainnet bond is charged yet.
          </p>
        </div>
      </section>

      <div className="flex items-center justify-between gap-3 border-t border-white/8 pt-4">
        <button
          type="button"
          onClick={onBack}
          className="focus-ring rounded-lg border border-white/12 px-3.5 py-2.5 text-sm text-slate-300 hover:bg-white/[0.06]"
        >
          ← Back
        </button>
        <button
          type="button"
          disabled={!draft.acknowledgeSlash || bond < MIN_BOND_SOL}
          onClick={onNext}
          className="focus-ring inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#00F0FF] to-[#14F195] px-4 py-2.5 text-sm font-semibold text-[#04070E] transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          Continue to sign & submit →
        </button>
      </div>
    </div>
  );
}
