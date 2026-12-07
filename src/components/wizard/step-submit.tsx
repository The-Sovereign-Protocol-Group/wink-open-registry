"use client";

import { cn, formatSol, truncateMiddle } from "@/lib/cn";
import {
  canonicalize,
  prettyJson,
  prPathFor,
  signedMessageFor,
  type CasePayload,
} from "@/lib/canonical";
import { GITHUB_ISSUE_URL, GITHUB_REPO, TIERS } from "@/lib/constants";
import { Badge, CopyButton, LiveBadge, Mono, SectionLabel } from "@/components/ui";
import { useWallet } from "@solana/wallet-adapter-react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileJson,
  Github,
  Loader2,
  PenLine,
  Radio,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

export function StepSubmit({
  payload,
  hash,
  signed,
  signature,
  signedMessage,
  signing,
  signError,
  onSign,
  onExport,
  onStage,
  onBack,
  staged,
}: {
  payload: CasePayload;
  hash: string | null;
  signed: boolean;
  signature: string | null;
  signedMessage: string | null;
  signing: boolean;
  signError: string | null;
  onSign: () => void;
  onExport: () => void;
  onStage: () => void;
  onBack: () => void;
  staged: boolean;
}) {
  const { connected, publicKey } = useWallet();
  const [copiedPath, setCopiedPath] = useState(false);

  const json = useMemo(() => prettyJson(payload), [payload]);
  const canonical = useMemo(() => canonicalize(payload), [payload]);
  const tier = TIERS.find((t) => t.tier === payload.reporter.tier) ?? TIERS[0]!;

  const issueUrl = useMemo(() => {
    const title = `[RED FLAG] ${payload.caseId} · ${payload.classification.category.replace(/_/g, " ")} · ${payload.target.host}`;
    const prPath = prPathFor(payload.caseId);
    const body = [
      `## Red Flag Case Submission`,
      ``,
      `**Case ID:** \`${payload.caseId}\``,
      `**Target:** \`${payload.target.host}\` (${payload.target.type})`,
      `**Category:** ${payload.classification.category}`,
      `**Severity:** ${payload.classification.severity.toUpperCase()}`,
      `**Cluster:** ${payload.cluster}`,
      `**Risk score:** ${payload.evidence.riskScore}/100`,
      `**Failed gates:** ${payload.evidence.failedChecks.join(", ") || "none"}`,
      `**Reporter:** ${payload.reporter.wallet ?? "unsigned draft"}`,
      `**Badge tier:** ${tier.badge} · **Bond:** ${payload.reporter.bondSol} SOL`,
      `**Optimistic window:** ${payload.optimisticWindow.hours}h — ${payload.optimisticWindow.reason}`,
      `**Off-chain proof:** ${signed ? `signed (${signature?.slice(0, 12)}…)` : "unsigned draft"}`,
      ``,
      `### Summary`,
      payload.evidence.summary,
      ``,
      `### Canonical payload`,
      `SHA-256: \`${hash ?? "pending"}\``,
      ``,
      `\`\`\`json`,
      json,
      `\`\`\``,
      ``,
      `### Maintainer steps`,
      `1. Create \`${prPath}\` with the JSON block above.`,
      `2. CI validates the case against \`schema/red-flag-case.schema.json\`.`,
      `3. Shortvec batch: case is queued for the next L1 Merkle root.`,
      ``,
      `_Submitted through the Wink Open Registry portal._`,
    ].join("\n");

    const params = new URLSearchParams({
      title,
      body,
      labels: "red-flag,case-submission,l2-staging",
    });
    return `${GITHUB_ISSUE_URL}?${params.toString()}`;
  }, [payload, json, hash, signed, signature, tier.badge]);

  const issueUrlIsLong = issueUrl.length > 7800;

  return (
    <div className="space-y-6" data-tour="auth">
      {/* Identity */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Deterministic case ID
          </p>
          <div className="mt-1 flex items-center gap-2">
            <Mono className="text-[15px] font-semibold text-[#22D3EE]">{payload.caseId}</Mono>
            <CopyButton value={payload.caseId} label="Copy ID" />
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            SHA-256 · canonical JSON
          </p>
          <div className="mt-1 flex items-center gap-2">
            <Mono className="min-w-0 truncate text-[11px] text-slate-200" title={hash ?? ""}>
              {hash ?? "computing…"}
            </Mono>
            {hash ? <CopyButton value={hash} label="Copy" /> : null}
          </div>
        </div>
      </div>

      {/* Auth */}
      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionLabel step="4.1">Off-chain cryptographic auth</SectionLabel>
          <LiveBadge />
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
          <span className="tabular font-semibold text-slate-200">signMessage</span> proves you control the
          reporter wallet without spending gas and without approving a single asset. The signed string is:
        </p>
        <pre className="tabular mt-2 overflow-x-auto rounded-lg border border-white/10 bg-[#05080f] px-3 py-2 text-[10.5px] text-[#22D3EE]">
{signedMessageFor(payload.caseId, hash ?? "<sha256>")}
        </pre>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!connected ? (
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <Wallet size={13} /> Connect a wallet to add an Ed25519 proof — or continue with an unsigned
              draft.
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="size-1.5 rounded-full bg-[#14F195]" />
              <span className="tabular">{truncateMiddle(publicKey?.toBase58() ?? "", 6, 6)}</span>
            </div>
          )}
          <button
            type="button"
            onClick={onSign}
            disabled={!connected || signing || !hash || signed}
            className={cn(
              "focus-ring ml-auto inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40",
              signed
                ? "border-[#14F195]/40 bg-[#14F195]/12 text-[#14F195]"
                : "border-[#8B5CF6]/40 bg-[#8B5CF6]/12 text-[#C4B5FD] hover:bg-[#8B5CF6]/20",
            )}
          >
            {signing ? <Loader2 size={13} className="animate-spin" /> : signed ? <ShieldCheck size={13} /> : <PenLine size={13} />}
            {signed ? "Signed" : "Sign message (0 gas)"}
          </button>
        </div>

        {signError ? (
          <p className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-[#FB7185]" role="alert">
            <AlertTriangle size={12} className="mt-0.5 shrink-0" /> {signError}
          </p>
        ) : null}

        {signed && signature ? (
          <div className="mt-2 rounded-lg border border-[#14F195]/25 bg-[#14F195]/[0.06] px-2.5 py-2">
            <p className="text-[9.5px] uppercase tracking-wider text-[#14F195]">Ed25519 signature</p>
            <p className="tabular mt-0.5 break-all text-[10px] text-slate-300">{signature}</p>
          </div>
        ) : (
          <p className="mt-2 text-[10px] text-slate-500">
            Unsigned draft export is fully supported — GitHub commit authorship then becomes your auth.
          </p>
        )}
      </section>

      {/* JSON preview */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionLabel step="4.2">
            Schema preview · <span className="tabular normal-case tracking-normal text-slate-500">schemaVersion&nbsp;1.0.0</span>
          </SectionLabel>
          <div className="flex items-center gap-1.5">
            <Badge tone="slate">
              <FileJson size={10} /> {prPathFor(payload.caseId)}
            </Badge>
            <CopyButton value={json} label="Copy JSON" />
          </div>
        </div>
        <pre className="tabular mt-2 max-h-64 overflow-auto rounded-xl border border-white/10 bg-[#05080f] p-3 text-[10px] leading-relaxed text-slate-300">
{json}
        </pre>
        <p className="tabular mt-1 text-[9.5px] text-slate-600">
          canonical bytes: {canonical.length} · keys sorted recursively
        </p>
      </section>

      {/* CTAs */}
      <section>
        <SectionLabel step="4.3">Submit</SectionLabel>
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          <a
            href={issueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring group flex flex-col gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] p-3.5 transition hover:border-[#00F0FF]/40 hover:bg-white/[0.07]"
          >
            <span className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
              <Github size={15} /> Submit via GitHub Issue / PR
            </span>
            <span className="text-[10.5px] leading-relaxed text-slate-400">
              Opens a pre-filled issue on{" "}
              <span className="tabular text-slate-300">{GITHUB_REPO}</span> with structured title, labels
              and the JSON payload.
            </span>
            <span className="tabular mt-0.5 flex items-center gap-1.5 text-[10px] text-[#22D3EE]">
              PR path: {prPathFor(payload.caseId)}{" "}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void navigator.clipboard?.writeText(prPathFor(payload.caseId)).then(() => {
                    setCopiedPath(true);
                    setTimeout(() => setCopiedPath(false), 1500);
                  });
                }}
                className="rounded border border-white/15 px-1.5 py-0.5 text-[9px] text-slate-300 hover:bg-white/10"
              >
                {copiedPath ? "copied" : "copy path"}
              </button>
            </span>
            {issueUrlIsLong ? (
              <span className="text-[9.5px] leading-relaxed text-[#F59E0B]">
                Payload is large — if GitHub truncates the body, paste the JSON you copied above.
              </span>
            ) : null}
          </a>

          <button
            type="button"
            onClick={onExport}
            className="focus-ring flex flex-col gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] p-3.5 text-left transition hover:border-[#14F195]/40 hover:bg-white/[0.07]"
          >
            <span className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
              <Download size={15} /> Download signed evidence bundle
            </span>
            <span className="text-[10.5px] leading-relaxed text-slate-400">
              A single <span className="tabular">.json</span> file: case payload, canonical hash, signature,
              checklist map and proof hashes. Drop it straight into a PR.
            </span>
            <span className="tabular mt-0.5 text-[10px] text-[#14F195]">
              {payload.caseId}.json · {signed ? "signed" : "unsigned"}
            </span>
          </button>

          <button
            type="button"
            onClick={onStage}
            className="focus-ring flex flex-col gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] p-3.5 text-left transition hover:border-[#8B5CF6]/45 hover:bg-white/[0.07]"
          >
            <span className="flex items-center gap-2 text-[12.5px] font-semibold text-white">
              <Radio size={15} /> Preview L2 staging receipt
            </span>
            <span className="text-[10.5px] leading-relaxed text-slate-400">
              Writes the report to this browser&apos;s localStorage so it appears instantly in the Live Case
              Queue with a live {payload.optimisticWindow.hours}h countdown.
            </span>
            <span className="tabular mt-0.5 text-[10px] text-[#C4B5FD]">
              local preview · not a network submission
            </span>
          </button>
        </div>

        {staged ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[#14F195]/30 bg-[#14F195]/[0.07] px-3 py-2.5">
            <CheckCircle2 size={14} className="text-[#14F195]" />
            <p className="text-[11px] text-[#14F195]">
              Staged locally — bond recorded at {formatSol(payload.reporter.bondSol)}.
            </p>
            <a
              href="/queue"
              className="tabular focus-ring ml-auto inline-flex items-center gap-1 rounded-md border border-[#14F195]/35 px-2 py-1 text-[10px] text-[#14F195] hover:bg-[#14F195]/15"
            >
              Open Live Case Queue <ExternalLink size={10} />
            </a>
          </div>
        ) : null}
      </section>

      <div className="flex items-center justify-between gap-3 border-t border-white/8 pt-4">
        <button
          type="button"
          onClick={onBack}
          className="focus-ring rounded-lg border border-white/12 px-3.5 py-2.5 text-sm text-slate-300 hover:bg-white/[0.06]"
        >
          ← Back
        </button>
        <div className="flex items-center gap-2">
          <a
            href={issueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#00F0FF] to-[#14F195] px-4 py-2.5 text-sm font-semibold text-[#04070E] transition hover:brightness-110"
          >
            <Send size={14} /> Submit report
          </a>
        </div>
      </div>
    </div>
  );
}
