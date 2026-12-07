"use client";

import { cn, formatSol, timeAgo, truncateMiddle } from "@/lib/cn";
import { CATEGORIES, SEVERITIES, STATUS_META, TIERS, verdictForScore } from "@/lib/constants";
import { scanAccount, scanTx } from "@/lib/scan";
import type { RegistryCase } from "@/lib/types";
import { Badge, CopyButton, Mono, ScoreRing } from "@/components/ui";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileJson,
  Gavel,
  ShieldAlert,
  XCircle,
} from "lucide-react";

export function CaseDrawer({
  record,
  cluster,
  onDispute,
}: {
  record: RegistryCase;
  cluster: "mainnet-beta" | "devnet";
  onDispute: (c: RegistryCase) => void;
}) {
  const band = verdictForScore(record.evidence.riskScore);
  const status = STATUS_META[record.status];
  const tier = TIERS.find((t) => t.tier === record.reporter.tier) ?? TIERS[0]!;
  const category = CATEGORIES.find((c) => c.value === record.classification.category);
  const severity = SEVERITIES.find((s) => s.value === record.classification.severity);

  const deadline = new Date(record.optimisticWindow.deadline).getTime();
  const closed = deadline <= Date.now();

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start gap-4">
        <ScoreRing
          score={record.evidence.riskScore}
          size={76}
          color={band.tone === "rose" ? "#F43F5E" : band.tone === "amber" ? "#F59E0B" : "#14F195"}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={status.tone as "cyan"}>{status.label}</Badge>
            <Badge tone={severity?.tone as "rose"}>{record.classification.severity}</Badge>
            <Badge tone="slate">{record.cluster}</Badge>
            {record.source !== "github" ? <Badge tone="amber">DEMO / PREVIEW</Badge> : null}
          </div>
          <h3 className="mt-1.5 break-all text-sm font-semibold text-white">{record.target.host}</h3>
          <p className="tabular mt-0.5 text-[10.5px] text-slate-500">
            {record.caseId} · submitted {timeAgo(record.submittedAt)} · {category?.label}
          </p>
        </div>
      </div>

      {/* Window */}
      <div className="grid gap-2 sm:grid-cols-3">
        <Metric label="Optimistic window" value={`${record.optimisticWindow.hours}h`} icon={Clock} />
        <Metric label="Bond" value={formatSol(record.reporter.bondSol)} icon={Gavel} />
        <Metric label="Badge tier" value={tier.badge} icon={ShieldAlert} />
      </div>
      <p className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2 text-[10.5px] leading-relaxed text-slate-400">
        <span className="text-slate-300">Window rationale:</span> {record.optimisticWindow.reason}
      </p>

      {/* Summary */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Summary</p>
        <p className="mt-1 whitespace-pre-wrap break-words text-[12px] leading-relaxed text-slate-300">
          {record.evidence.summary}
        </p>
      </div>

      {/* Failed gates */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Failed gates ({record.evidence.failedChecks.length}/14)
        </p>
        {record.evidence.failedChecks.length ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {record.evidence.failedChecks.map((f) => (
              <Badge key={f} tone="rose">
                {f}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#14F195]">
            <CheckCircle2 size={12} /> All gates passed
          </p>
        )}
      </div>

      {/* Decoded TX */}
      {record.evidence.decodedTx ? (
        <div className="rounded-xl border border-white/10 bg-[#05080f]/70 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Decoded transaction
          </p>
          <div className="tabular mt-1.5 grid grid-cols-2 gap-1 text-[10.5px] text-slate-300">
            <span>version: {record.evidence.decodedTx.version}</span>
            <span>ix: {record.evidence.decodedTx.instructionCount}</span>
            <span className="col-span-2 truncate">feePayer: {record.evidence.decodedTx.feePayer}</span>
          </div>
          {record.evidence.decodedTx.dangerousCalls.length ? (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {record.evidence.decodedTx.dangerousCalls.map((d, i) => (
                <li key={i}>
                  <Badge tone="rose">{d.kind}</Badge>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {/* Victim TX */}
      {record.evidence.victimTxSignature ? (
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Reference victim transaction
          </p>
          <div className="mt-1 flex items-center gap-2">
            <Mono className="min-w-0 flex-1 truncate text-slate-300" title={record.evidence.victimTxSignature}>
              {truncateMiddle(record.evidence.victimTxSignature, 10, 8)}
            </Mono>
            <CopyButton value={record.evidence.victimTxSignature} />
            <a
              href={scanTx(record.evidence.victimTxSignature, record.cluster)}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring inline-flex items-center gap-1 rounded-md border border-[#14F195]/30 bg-[#14F195]/10 px-2 py-1 text-[10px] text-[#14F195] hover:bg-[#14F195]/20"
            >
              Verify <ArrowUpRight size={10} />
            </a>
          </div>
        </div>
      ) : null}

      {/* Reporter */}
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-white/8 bg-white/[0.02] p-2.5">
          <p className="text-[9.5px] uppercase tracking-wider text-slate-500">Reporter</p>
          {record.reporter.wallet ? (
            <a
              href={scanAccount(record.reporter.wallet, cluster)}
              target="_blank"
              rel="noopener noreferrer"
              className="tabular mt-0.5 flex items-center gap-1 break-all text-[10.5px] text-[#22D3EE] hover:underline"
            >
              {record.reporter.wallet} <ArrowUpRight size={9} className="shrink-0" />
            </a>
          ) : (
            <p className="mt-0.5 text-[10.5px] text-slate-400">Unsigned draft (GitHub-only auth)</p>
          )}
        </div>
        <div className="rounded-lg border border-white/8 bg-white/[0.02] p-2.5">
          <p className="text-[9.5px] uppercase tracking-wider text-slate-500">Proof status</p>
          <p
            className={cn(
              "mt-0.5 flex items-center gap-1 text-[10.5px]",
              record.reporter.signed ? "text-[#14F195]" : "text-slate-400",
            )}
          >
            {record.reporter.signed ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
            {record.reporter.signed ? "Ed25519 signMessage proof attached" : "No signature (draft)"}
          </p>
        </div>
      </div>

      {/* Proofs */}
      {record.evidence.proofs.length ? (
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Proof hashes ({record.evidence.proofs.length})
          </p>
          <ul className="mt-1.5 space-y-1">
            {record.evidence.proofs.map((p) => (
              <li key={p.sha256} className="tabular truncate rounded bg-white/[0.03] px-2 py-1 text-[9.5px] text-slate-400">
                {p.name} · {p.width}×{p.height} · {p.sha256.slice(0, 24)}…
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Resolution / Merkle */}
      {record.resolution ? (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Arbitration resolution
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{record.resolution.note}</p>
          <div className="tabular mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-400">
            <span>verdict: {record.resolution.verdict}</span>
            <span>refund: {record.resolution.refundPct}%</span>
            <span>fee: {record.resolution.feePct}%</span>
            <span>slash: {record.resolution.slashPct}%</span>
            <span>payout: {formatSol(record.resolution.bondPayoutSol)}</span>
          </div>
        </div>
      ) : null}

      {record.merkleRoot ? (
        <div className="rounded-lg border border-[#8B5CF6]/25 bg-[#8B5CF6]/[0.07] p-2.5">
          <p className="text-[9.5px] uppercase tracking-wider text-[#C4B5FD]">L1 Merkle root (batched)</p>
          <p className="tabular mt-0.5 break-all text-[10px] text-slate-300">{record.merkleRoot}</p>
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">
        <button
          type="button"
          onClick={() => onDispute(record)}
          disabled={closed && record.status !== "challenged"}
          className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-3 py-2 text-[11px] font-semibold text-[#F59E0B] transition hover:bg-[#F59E0B]/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Gavel size={12} /> Submit counter-evidence / appeal
        </button>
        <span className="tabular flex items-center gap-1 text-[9.5px] text-slate-600">
          <FileJson size={10} /> cases/{record.status === "staged_l2" ? "pending" : "finalized"}/
          {record.caseId}.json
        </span>
        {closed ? (
          <Badge tone="slate">
            <AlertTriangle size={9} /> window closed
          </Badge>
        ) : null}
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <div className="rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2">
      <p className="flex items-center gap-1 text-[9.5px] uppercase tracking-wider text-slate-500">
        <Icon size={9} /> {label}
      </p>
      <p className="tabular mt-0.5 truncate text-[11.5px] font-semibold text-slate-100">{value}</p>
    </div>
  );
}
