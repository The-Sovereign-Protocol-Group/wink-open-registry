"use client";

import { cn } from "@/lib/cn";
import {
  buildCasePayload,
  caseHash,
  generateCaseId,
  prettyJson,
  signedMessageFor,
  type CasePayload,
} from "@/lib/canonical";
import { MIN_BOND_SOL, TIERS } from "@/lib/constants";
import { base58Encode } from "@/lib/scan";
import { passAllChecklist, scoreChecklist } from "@/lib/score";
import type { RegistryCase } from "@/lib/types";
import { canonicalHostFromInput } from "@/lib/validation";
import { addLocalCase, useCluster, useMergedCases } from "@/store/use-cases";
import { Badge, LiveBadge } from "@/components/ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { AlertTriangle, Check, Download, ShieldCheck } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { StepTarget, type TargetDraft } from "./step-target";
import { StepForensics, type ForensicsDraft } from "./step-forensics";
import { StepBond, type BondDraft } from "./step-bond";
import { StepSubmit } from "./step-submit";

const STEPS = [
  { id: 1, label: "Target", blurb: "Classify the threat" },
  { id: 2, label: "Forensics", blurb: "14-point inspection" },
  { id: 3, label: "Bond", blurb: "Tier & rollup window" },
  { id: 4, label: "Sign", blurb: "Prove & submit" },
] as const;

export function SubmissionWizard() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const { cases: existingCases } = useMergedCases();
  const [globalCluster] = useCluster();
  const { publicKey, signMessage } = useWallet();

  const [target, setTarget] = useState<TargetDraft>({
    type: "blink_url",
    raw: "",
    cluster: globalCluster,
    category: null,
    severity: "high",
  });

  const [forensics, setForensics] = useState<ForensicsDraft>({
    checklist: passAllChecklist(),
    summary: "",
    victimTxSignature: "",
    decodedTx: null,
    txInput: "",
    proofs: [],
  });

  const [bond, setBond] = useState<BondDraft>({
    tier: 0,
    bondSol: 0.25,
    acknowledgeSlash: false,
  });

  const [signature, setSignature] = useState<string | null>(null);
  const [signedMessage, setSignedMessage] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);
  const [staged, setStaged] = useState(false);
  const [hash, setHash] = useState<string | null>(null);

  const wallet = publicKey?.toBase58() ?? null;

  const parsedTarget = useMemo(() => {
    if (!target.raw.trim()) return null;
    if (target.type === "program_id" || target.type === "drainer_wallet") {
      return { host: target.raw.trim(), url: null };
    }
    const res = canonicalHostFromInput(target.raw);
    return res ? { host: res.host, url: res.url } : null;
  }, [target.raw, target.type]);

  const score = useMemo(() => scoreChecklist(forensics.checklist), [forensics.checklist]);

  const [submittedAt] = useState(() => new Date());

  const caseId = useMemo(
    () =>
      generateCaseId({
        submittedAt,
        host: parsedTarget?.host ?? "unknown",
        wallet,
        entropy: `${target.category ?? ""}|${target.severity}|${forensics.summary.slice(0, 40)}`,
      }),
    [submittedAt, parsedTarget?.host, wallet, target.category, target.severity, forensics.summary],
  );

  const windowHours = useMemo<24 | 48 | 72>(() => {
    if (
      target.category === "wallet_drainer" &&
      target.severity === "critical" &&
      forensics.victimTxSignature
    )
      return 24;
    if (
      target.category === "typosquat_homograph" ||
      target.category === "fake_airdrop_phishing" ||
      target.category === "bait_switch_redirect"
    )
      return 48;
    if (target.severity === "critical") return 24;
    return 48;
  }, [target.category, target.severity, forensics.victimTxSignature]);

  const windowReason = useMemo(() => {
    if (windowHours === 24) {
      return target.category === "wallet_drainer" &&
        target.severity === "critical" &&
        forensics.victimTxSignature
        ? "24h fast-track — critical drainer with a reference victim transaction signature."
        : "24h fast-track — critical severity reported by a verified inspector.";
    }
    if (windowHours === 72) return "72h extended — previously trusted / high-traffic domain.";
    return "48h standard — phishing / spoofed host requires owner response time.";
  }, [windowHours, target.category, target.severity, forensics.victimTxSignature]);

  const payload = useMemo<CasePayload>(() => {
    const startedAt = submittedAt.toISOString();
    const deadline = new Date(submittedAt.getTime() + windowHours * 3600_000).toISOString();
    const record: RegistryCase = {
      caseId,
      submittedAt: startedAt,
      cluster: target.cluster,
      target: {
        type: target.type,
        raw: target.raw.trim(),
        host: parsedTarget?.host ?? "",
        url: parsedTarget?.url ?? null,
      },
      classification: {
        category: target.category ?? "wallet_drainer",
        severity: target.severity,
      },
      evidence: {
        checklist: forensics.checklist,
        riskScore: score.score,
        failedChecks: score.failedChecks,
        summary: forensics.summary.trim(),
        victimTxSignature: forensics.victimTxSignature.trim() || null,
        decodedTx: forensics.decodedTx,
        proofs: forensics.proofs,
      },
      reporter: {
        wallet,
        tier: bond.tier,
        bondSol: Math.max(MIN_BOND_SOL, bond.bondSol),
        signed: Boolean(signature),
        signature: signature ?? null,
        signedMessage: signedMessage ?? null,
      },
      optimisticWindow: {
        hours: windowHours,
        reason: windowReason,
        startedAt,
        deadline,
      },
      status: "staged_l2",
      resolution: null,
      source: "local",
    };
    return buildCasePayload(record);
  }, [
    caseId,
    submittedAt,
    target,
    parsedTarget,
    forensics,
    score,
    wallet,
    bond,
    signature,
    signedMessage,
    windowHours,
    windowReason,
  ]);

  const recomputeHash = useCallback(async () => {
    const h = await caseHash(payload);
    setHash(h);
    return h;
  }, [payload]);

  const handleAdvance = useCallback((next: 1 | 2 | 3 | 4) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const onSign = useCallback(async () => {
    setSignError(null);
    if (!publicKey || !signMessage) {
      setSignError(
        "No signMessage-capable wallet connected. Export an unsigned draft and authenticate via the GitHub commit instead.",
      );
      return;
    }
    setSigning(true);
    try {
      const h = await recomputeHash();
      const message = signedMessageFor(caseId, h);
      const bytes = new TextEncoder().encode(message);
      const result = await signMessage(bytes);
      setSignature(base58Encode(new Uint8Array(result)));
      setSignedMessage(message);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Signing was rejected.";
      setSignError(
        /reject|denied|cancel/i.test(raw)
          ? "Signature request was cancelled in your wallet. Nothing was signed or sent."
          : raw,
      );
    } finally {
      setSigning(false);
    }
  }, [publicKey, signMessage, recomputeHash, caseId]);

  const onExport = useCallback(async () => {
    const h = hash ?? (await recomputeHash());
    const bundle = {
      schemaVersion: "1.0.0",
      integrity: {
        algorithm: "sha256",
        canonicalHash: h,
        signedMessage: signedMessage ?? null,
        signature,
        note: "canonicalHash is SHA-256 over the canonical (recursively sorted, whitespace-free) JSON of `case`.",
      },
      case: payload,
    };
    const blob = new Blob([prettyJson(bundle)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${caseId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [hash, recomputeHash, caseId, signature, signedMessage, payload]);

  const onStage = useCallback(async () => {
    await recomputeHash();
    addLocalCase({
      ...payload,
      source: "local",
      merkleRoot: null,
      challenged: false,
    });
    setStaged(true);
  }, [recomputeHash, payload]);

  const tier = TIERS.find((t) => t.tier === bond.tier) ?? TIERS[0]!;
  const bandTone =
    score.band.tone === "rose" ? "rose" : score.band.tone === "amber" ? "amber" : "emerald";

  return (
    <div data-tour="wizard" className="space-y-5">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s) => {
          const active = step === s.id;
          const done = step > s.id;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => (s.id < step ? handleAdvance(s.id as 1 | 2 | 3 | 4) : undefined)}
                disabled={s.id > step}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "focus-ring flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition",
                  active
                    ? "border-[#00F0FF]/45 bg-[#00F0FF]/[0.07]"
                    : done
                      ? "border-[#14F195]/25 bg-[#14F195]/[0.05] hover:bg-[#14F195]/[0.09]"
                      : "border-white/10 bg-white/[0.02] opacity-60",
                )}
              >
                <span
                  className={cn(
                    "tabular grid size-6 shrink-0 place-items-center rounded-full border text-[10px] font-bold",
                    active
                      ? "border-[#00F0FF]/50 bg-[#00F0FF]/20 text-[#22D3EE]"
                      : done
                        ? "border-[#14F195]/45 bg-[#14F195]/20 text-[#14F195]"
                        : "border-white/15 text-slate-500",
                  )}
                >
                  {done ? <Check size={11} /> : s.id}
                </span>
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block truncate text-[12px] font-semibold",
                      active ? "text-white" : done ? "text-[#14F195]" : "text-slate-400",
                    )}
                  >
                    {s.label}
                  </span>
                  <span className="block truncate text-[9.5px] text-slate-500">{s.blurb}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="card-glass p-4 sm:p-6">
        {step === 1 ? (
          <StepTarget
            draft={target}
            onChange={(patch) => {
              setTarget((prev) => ({ ...prev, ...patch }));
              if (patch.raw !== undefined) setStaged(false);
            }}
            existingCases={existingCases}
            onNext={() => handleAdvance(2)}
          />
        ) : null}

        {step === 2 ? (
          <StepForensics
            draft={forensics}
            onChange={(patch) => setForensics((prev) => ({ ...prev, ...patch }))}
            cluster={target.cluster}
            onNext={() => handleAdvance(3)}
            onBack={() => handleAdvance(1)}
          />
        ) : null}

        {step === 3 ? (
          <StepBond
            draft={bond}
            onChange={(patch) => setBond((prev) => ({ ...prev, ...patch }))}
            category={target.category}
            severity={target.severity}
            hasTxProof={Boolean(forensics.victimTxSignature)}
            previouslyTrusted={false}
            onNext={() => {
              void recomputeHash();
              handleAdvance(4);
            }}
            onBack={() => handleAdvance(2)}
          />
        ) : null}

        {step === 4 ? (
          <StepSubmit
            payload={payload}
            hash={hash}
            signed={Boolean(signature)}
            signature={signature}
            signedMessage={signedMessage}
            signing={signing}
            signError={signError}
            onSign={() => void onSign()}
            onExport={() => void onExport()}
            onStage={() => void onStage()}
            onBack={() => handleAdvance(3)}
            staged={staged}
          />
        ) : null}
      </div>

      <div className="card-glass sticky bottom-[58px] z-20 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 xl:bottom-3">
        <LiveBadge />
        <span className="tabular text-[10.5px] text-slate-400">
          {parsedTarget?.host ? (
            <>
              target <span className="text-[#22D3EE]">{parsedTarget.host}</span>
            </>
          ) : (
            "no target yet"
          )}
        </span>
        <span className="tabular text-[10.5px] text-slate-400">
          score <span className="text-white">{score.score}</span>/100
        </span>
        <Badge tone={bandTone}>{score.band.label}</Badge>
        <span className="tabular text-[10.5px] text-slate-400">
          bond <span className="text-white">{bond.bondSol.toFixed(2)} SOL</span> · {tier.badge}
        </span>
        <span className="tabular text-[10.5px] text-slate-400">
          window <span className="text-white">{windowHours}h</span>
        </span>
        <a
          href="/queue"
          className="focus-ring ml-auto inline-flex items-center gap-1 rounded-md border border-white/12 px-2 py-1 text-[10px] text-slate-300 hover:bg-white/10"
        >
          queue →
        </a>
        <button
          type="button"
          onClick={() => void onExport()}
          className="focus-ring inline-flex items-center gap-1 rounded-md border border-white/12 px-2 py-1 text-[10px] text-slate-300 hover:bg-white/10"
        >
          <Download size={10} /> bundle
        </button>
        <span className="hidden items-center gap-1 text-[9.5px] text-slate-600 xl:flex">
          <ShieldCheck size={10} /> client-side only · nothing leaves your browser until you submit
        </span>
      </div>

      {signError && step !== 4 ? (
        <p className="flex items-center gap-1.5 text-[10.5px] text-[#FB7185]">
          <AlertTriangle size={12} /> {signError}
        </p>
      ) : null}
    </div>
  );
}
