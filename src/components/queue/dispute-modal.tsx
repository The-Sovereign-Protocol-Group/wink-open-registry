"use client";

import { cn, formatSol } from "@/lib/cn";
import { scanAccount } from "@/lib/scan";
import type { RegistryCase } from "@/lib/types";
import { updateLocalCase } from "@/store/use-cases";
import { Badge, Button, CopyButton, Modal, Mono, SectionLabel, VisionBadge } from "@/components/ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { AlertTriangle, CheckCircle2, Gavel, Scale } from "lucide-react";
import { useMemo, useState } from "react";

const COUNTER_BOND_MULTIPLIER = 1.5;

export function DisputeModal({
  record,
  open,
  onClose,
  local,
}: {
  record: RegistryCase | null;
  open: boolean;
  onClose: () => void;
  local: boolean;
}) {
  const { publicKey } = useWallet();
  const [statement, setStatement] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [ack, setAck] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const counterBond = useMemo(
    () => (record ? (record.reporter.bondSol * COUNTER_BOND_MULTIPLIER).toFixed(3) : "0"),
    [record],
  );

  if (!record) return null;

  const valid = statement.trim().length >= 40 && ack;

  const submit = () => {
    setError(null);
    if (!valid) {
      setError("A statement of at least 40 characters plus the arbitration acknowledgement is required.");
      return;
    }
    if (local) {
      updateLocalCase(record.caseId, { status: "challenged", challenged: true });
    }
    setSubmitted(true);
  };

  const close = () => {
    setSubmitted(false);
    setStatement("");
    setEvidenceUrl("");
    setAck(false);
    setError(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Submit Counter-Evidence / Appeal"
      subtitle={`Case ${record.caseId} · ${record.target.host}`}
      size="lg"
      footer={
        submitted ? (
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] text-[#14F195]">
              <CheckCircle2 size={13} /> Appeal recorded
            </span>
            <Button onClick={close} className="text-xs">Done</Button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="tabular text-[10px] text-slate-500">
              counter-bond {counterBond} SOL · simulated
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={close} className="text-xs">Cancel</Button>
              <Button onClick={submit} disabled={!valid} className="text-xs">
                <Gavel size={13} /> File appeal
              </Button>
            </div>
          </div>
        )
      }
    >
      {submitted ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#14F195]/30 bg-[#14F195]/[0.07] p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-semibold text-[#14F195]">
              <CheckCircle2 size={15} /> Counter-evidence filed
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
              {local
                ? "This case is stored locally in your browser, so the status was moved to CHALLENGED immediately. In production the appeal is a PR against cases/pending/."
                : "This DEMO case is read-only. In production your appeal opens a PR against cases/pending/ and pauses the challenge clock."}
            </p>
          </div>
          <div>
            <SectionLabel>Next step — open a PR</SectionLabel>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              Appeals use the same GitOps path as reports. Add{" "}
              <Mono className="text-[#22D3EE]">cases/disputes/{record.caseId}.json</Mono> with your
              statement, counter-evidence URL and counter-bond commitment. A Gold Guardian panel reviews
              within the remaining window.
            </p>
          </div>
          {publicKey ? (
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
              <span className="text-[10px] text-slate-500">appellant</span>
              <Mono className="flex-1 truncate text-slate-300">{publicKey.toBase58()}</Mono>
              <a
                href={scanAccount(publicKey.toBase58(), record.cluster)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-[#22D3EE] hover:underline"
              >
                scan ↗
              </a>
            </div>
          ) : (
            <p className="text-[10.5px] text-slate-500">
              Tip: connect a wallet so the appellant address is committed alongside the appeal.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2 rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/[0.06] p-3">
            <p className="text-[11px] leading-relaxed text-slate-300">
              <span className="font-semibold text-[#C4B5FD]">Counter-bond arbitration.</span> The domain
              owner may contest a staged verdict by locking a counter-bond of{" "}
              <span className="tabular text-white">{counterBond} SOL</span> (1.5× the reporter bond). A panel
              of <span className="text-[#C4B5FD]">three Gold Guardians</span> reviews both evidence bundles.
              The losing side forfeits its bond to the winner; a split panel softens the slash to 40%.
            </p>
            <VisionBadge className="hidden shrink-0 sm:inline-flex" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Reporter bond", value: formatSol(record.reporter.bondSol) },
              { label: "Counter-bond", value: `${counterBond} SOL` },
              { label: "Panel", value: "3× Gold" },
            ].map((s) => (
              <div key={s.label} className="rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2">
                <p className="text-[9px] uppercase tracking-wider text-slate-500">{s.label}</p>
                <p className="tabular mt-0.5 text-[11px] font-semibold text-slate-100">{s.value}</p>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="appeal-statement" className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              <span>Counter-evidence statement</span>
              <span className={cn("tabular", statement.trim().length >= 40 ? "text-slate-500" : "text-[#FB7185]")}>
                {statement.trim().length}/1200 · min 40
              </span>
            </label>
            <textarea
              id="appeal-statement"
              data-autofocus
              value={statement}
              onChange={(e) => setStatement(e.target.value.slice(0, 1200))}
              rows={5}
              placeholder="State precisely why the report is wrong: what the instruction actually does, who controls the program, and what the simulation shows with your own RPC."
              className="focus-ring mt-1.5 w-full resize-y rounded-xl border border-white/12 bg-[#05080f]/80 px-3 py-2.5 text-[12px] leading-relaxed text-white placeholder:text-slate-600"
            />
          </div>

          <div>
            <label htmlFor="appeal-url" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Evidence URL (optional)
            </label>
            <input
              id="appeal-url"
              value={evidenceUrl}
              onChange={(e) => setEvidenceUrl(e.target.value.trim().slice(0, 500))}
              placeholder="https://your-domain.com/security-attestation.json"
              className="focus-ring mt-1.5 w-full rounded-xl border border-white/12 bg-[#05080f]/80 px-3 py-2 text-[11.5px] text-white placeholder:text-slate-600"
            />
          </div>

          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition",
              ack ? "border-[#14F195]/30 bg-[#14F195]/[0.05]" : "border-white/12 bg-white/[0.02]",
            )}
          >
            <input
              type="checkbox"
              checked={ack}
              onChange={(e) => setAck(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[#14F195]"
            />
            <span className="text-[11px] leading-relaxed text-slate-300">
              I acknowledge that a frivolous appeal forfeits the full counter-bond, and that guardian
              decisions are final for the current epoch.
            </span>
          </label>

          {error ? (
            <p className="flex items-start gap-1.5 text-[10.5px] text-[#FB7185]" role="alert">
              <AlertTriangle size={12} className="mt-0.5 shrink-0" /> {error}
            </p>
          ) : null}

          <div className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2">
            <Scale size={12} className="text-slate-500" />
            <span className="text-[10px] text-slate-500">
              Appeals never delete the original report — both bundles are anchored together.
            </span>
            <CopyButton value={`cases/disputes/${record.caseId}.json`} label="copy path" className="ml-auto" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="slate">window {record.optimisticWindow.hours}h</Badge>
            <Badge tone={record.status === "challenged" ? "violet" : "cyan"}>
              {record.status.replace(/_/g, " ")}
            </Badge>
          </div>
        </div>
      )}
    </Modal>
  );
}
