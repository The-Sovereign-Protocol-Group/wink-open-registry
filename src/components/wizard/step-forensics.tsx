"use client";

import { CHECKS, CHECKS_BY_LAYER, LAYERS, MAX_SCORE, TONE_CLASSES } from "@/lib/constants";
import { cn, formatBytes } from "@/lib/cn";
import { sha256Hex } from "@/lib/canonical";
import { decodeSerializedTransaction, isVettedProgram, programLabel } from "@/lib/decode";
import { scanTx } from "@/lib/scan";
import { signatureSchema } from "@/lib/validation";
import { scoreChecklist } from "@/lib/score";
import type { CheckId, Cluster, DecodedTxSummary, ProofFile } from "@/lib/types";
import { Badge, InfoTip, LiveBadge, SectionLabel, ScoreRing } from "@/components/ui";
import {
  AlertTriangle,
  ChevronDown,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  ScanLine,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const MAX_PROOFS = 3;
const ALLOWED_MIME = ["image/png", "image/webp", "image/jpeg"] as const;

type PrescanResult = {
  url: string;
  host: string;
  hops: { url: string; status: number; location: string | null }[];
  status: number;
  contentType: string | null;
  error: string | null;
  action: {
    type: string | null;
    title: string | null;
    icon: string | null;
    hasNext: boolean;
    nextHost: string | null;
    sameOriginNext: boolean;
  } | null;
};

export type ForensicsDraft = {
  checklist: Record<CheckId, boolean>;
  summary: string;
  victimTxSignature: string;
  decodedTx: DecodedTxSummary | null;
  txInput: string;
  proofs: ProofFile[];
};

export function StepForensics({
  draft,
  onChange,
  cluster,
  onNext,
  onBack,
}: {
  draft: ForensicsDraft;
  onChange: (patch: Partial<ForensicsDraft>) => void;
  cluster: Cluster;
  onNext: () => void;
  onBack: () => void;
}) {
  const [openLayers, setOpenLayers] = useState<Record<string, boolean>>({
    A: true,
    B: true,
    C: true,
    D: true,
  });
  const [txBusy, setTxBusy] = useState(false);
  const [scanUrl, setScanUrl] = useState("");
  const [scanBusy, setScanBusy] = useState(false);
  const [scanResult, setScanResult] = useState<PrescanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const result = useMemo(() => scoreChecklist(draft.checklist), [draft.checklist]);
  const toneClass = TONE_CLASSES[result.band.tone] ?? TONE_CLASSES.slate;

  const toggle = (id: CheckId, layer: string) => {
    const next = { ...draft.checklist, [id]: !draft.checklist[id] };
    // keep layer open when deselecting
    setOpenLayers((prev) => ({ ...prev, [layer]: prev[layer] ?? true }));
    onChange({ checklist: next });
  };

  const setLayerAll = (layerKey: "A" | "B" | "C" | "D", value: boolean) => {
    const next = { ...draft.checklist };
    for (const c of CHECKS_BY_LAYER[layerKey]) next[c.id] = value;
    onChange({ checklist: next });
  };

  const decodeTx = useCallback(
    (input: string) => {
      onChange({ txInput: input });
      if (!input.trim()) {
        setTxError(null);
        onChange({ txInput: "", decodedTx: null });
        return;
      }
      setTxBusy(true);
      setTxError(null);
      // Yield to paint so the spinner shows, then decode locally.
      setTimeout(() => {
        const res = decodeSerializedTransaction(input.trim());
        if (res.ok) {
          onChange({ decodedTx: res.summary });
          setTxError(null);
        } else {
          onChange({ decodedTx: null });
          setTxError(res.error);
        }
        setTxBusy(false);
      }, 120);
    },
    [onChange],
  );

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      setFileError(null);
      const incoming = Array.from(files);
      const accepted: ProofFile[] = [];
      const current = [...draft.proofs];

      for (const file of incoming) {
        if (current.length + accepted.length >= MAX_PROOFS) {
          setFileError(`Maximum ${MAX_PROOFS} proof files.`);
          break;
        }
        if (!ALLOWED_MIME.includes(file.type as (typeof ALLOWED_MIME)[number])) {
          setFileError(`"${file.name}" rejected — PNG, WebP or JPG only. SVG and HTML are never accepted.`);
          continue;
        }
        if (file.size > MAX_PROOF_BYTES) {
          setFileError(`"${file.name}" is ${formatBytes(file.size)} — the limit is 5 MB per file.`);
          continue;
        }
        try {
          // Read + hash + measure dimensions entirely client-side.
          const buffer = await file.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          const hash = await sha256Hex(bytes);
          const dims = await imageDimensions(file);
          accepted.push({
            name: file.name.slice(0, 160),
            mime: file.type as ProofFile["mime"],
            sizeBytes: file.size,
            width: dims.width,
            height: dims.height,
            sha256: hash,
          });
        } catch {
          setFileError(`Could not read "${file.name}".`);
        }
      }

      if (accepted.length > 0) onChange({ proofs: [...draft.proofs, ...accepted] });
    },
    [draft.proofs, onChange],
  );

  const summaryValid = draft.summary.trim().length >= 30;
  const txValid = !draft.victimTxSignature.trim() || signatureSchema.safeParse(draft.victimTxSignature.trim()).success;

  return (
    <div className="space-y-7" data-tour="checklist">
      {/* Score header */}
      <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-gradient-to-br from-white/[0.04] to-transparent p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <ScoreRing score={result.score} color={result.band.tone === "rose" ? "#F43F5E" : result.band.tone === "amber" ? "#F59E0B" : "#14F195"} />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              14-Point Wink Inspector
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="tabular text-2xl font-bold text-white">{result.score}</span>
              <span className="tabular text-xs text-slate-500">/ {MAX_SCORE}</span>
            </div>
            <span className={cn("mt-1.5 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider", toneClass)}>
              {result.band.label}
            </span>
          </div>
        </div>
        <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
          {LAYERS.map((l) => {
            const ls = result.layerScores[l.id];
            const pct = ls.max ? (ls.earned / ls.max) * 100 : 0;
            return (
              <div key={l.id} className="rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2">
                <p className="tabular text-[10px] text-slate-500">
                  Layer {l.id} · {ls.earned}/{ls.max}
                </p>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      background: pct >= 85 ? "#14F195" : pct >= 50 ? "#F59E0B" : "#F43F5E",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-slate-500">
        {result.band.blurb} Verdict bands:{" "}
        <span className="text-[#14F195]">85–100 Safe</span> ·{" "}
        <span className="text-[#14F195]">60–84 Caution</span> ·{" "}
        <span className="text-[#F59E0B]">30–59 Watchlist</span> ·{" "}
        <span className="text-[#F43F5E]">0–29 Jailed</span>. A Critical severity report with the{" "}
        <span className="tabular">AUTHORITY_TRAP_SCAN</span> or{" "}
        <span className="tabular">RPC_SIM_STATE_DIFF</span> gate failed is jailed regardless of score
        band.
      </p>

      {/* Checklist layers */}
      <div className="space-y-2.5">
        {LAYERS.map((layer) => {
          const checks = CHECKS_BY_LAYER[layer.id];
          const layerScore = result.layerScores[layer.id];
          const open = openLayers[layer.id] ?? true;
          const failedInLayer = checks.filter((c) => !draft.checklist[c.id]).length;
          return (
            <div key={layer.id} className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
              <button
                type="button"
                onClick={() => setOpenLayers((p) => ({ ...p, [layer.id]: !open }))}
                aria-expanded={open}
                className="focus-ring flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-white/[0.03]"
              >
                <span
                  className={cn(
                    "tabular grid size-6 shrink-0 place-items-center rounded-md border text-[10px] font-bold",
                    failedInLayer === 0
                      ? "border-[#14F195]/35 bg-[#14F195]/12 text-[#14F195]"
                      : "border-[#F43F5E]/35 bg-[#F43F5E]/10 text-[#FB7185]",
                  )}
                >
                  {layer.id}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-semibold text-slate-100">{layer.title}</span>
                  <span className="mt-0.5 block truncate text-[10px] text-slate-500">{layer.subtitle}</span>
                </span>
                <span className="tabular shrink-0 text-[10px] text-slate-400">
                  {layerScore.earned}/{layerScore.max}
                </span>
                <ChevronDown size={14} className={cn("shrink-0 text-slate-500 transition-transform", open && "rotate-180")} />
              </button>

              {open ? (
                <div className="border-t border-white/8 px-3 py-2">
                  <div className="flex items-center justify-end gap-2 pb-1.5">
                    <button
                      type="button"
                      onClick={() => setLayerAll(layer.id, true)}
                      className="tabular focus-ring rounded px-1.5 py-0.5 text-[10px] text-slate-500 hover:text-[#14F195]"
                    >
                      pass all
                    </button>
                    <span className="text-white/10">|</span>
                    <button
                      type="button"
                      onClick={() => setLayerAll(layer.id, false)}
                      className="tabular focus-ring rounded px-1.5 py-0.5 text-[10px] text-slate-500 hover:text-[#FB7185]"
                    >
                      fail all
                    </button>
                  </div>
                  <ul className="space-y-1">
                    {checks.map((check) => {
                      const passed = draft.checklist[check.id];
                      return (
                        <li key={check.id}>
                          <label
                            className={cn(
                              "flex cursor-pointer items-start gap-3 rounded-lg border px-2.5 py-2 transition",
                              passed
                                ? "border-[#14F195]/20 bg-[#14F195]/[0.05]"
                                : "border-white/8 bg-white/[0.015] hover:bg-white/[0.04]",
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={passed}
                              onChange={() => toggle(check.id, layer.id)}
                              className="peer sr-only"
                            />
                            <span
                              aria-hidden
                              className={cn(
                                "mt-0.5 grid size-4 shrink-0 place-items-center rounded border transition peer-focus-visible:ring-2 peer-focus-visible:ring-[#00F0FF] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#04070E]",
                                passed ? "border-[#14F195] bg-[#14F195] text-[#04070E]" : "border-white/25 bg-transparent",
                              )}
                            >
                              {passed ? (
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
                                  <path d="M1.5 5.2l2.3 2.3L8.5 2.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              ) : null}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="tabular text-[11.5px] font-semibold text-slate-100">{check.label}</span>
                                <span className="tabular rounded bg-white/[0.06] px-1 text-[9px] text-slate-400">
                                  {check.points} pt
                                </span>
                                {!passed ? (
                                  <span className="text-[9px] font-semibold uppercase tracking-wider text-[#FB7185]">
                                    fail
                                  </span>
                                ) : null}
                              </span>
                              <span className="mt-0.5 block text-[10.5px] leading-relaxed text-slate-500">
                                {check.help}
                              </span>
                              {!passed ? (
                                <span className="mt-1 block text-[10px] leading-relaxed text-[#FB7185]/85">
                                  ⟶ {check.failHint}
                                </span>
                              ) : null}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Server-side SSRF-guarded pre-scan */}
      <section>
        <div className="flex items-center gap-2">
          <SectionLabel step="2.1b">Advisory live Action pre-scan</SectionLabel>
          <LiveBadge />
          <InfoTip text="Runs server-side with an SSRF guard: private / reserved address ranges are blocked, redirects are capped at 3 hops and the whole request times out at 5s. Only JSON is parsed." />
        </div>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            value={scanUrl}
            onChange={(e) => setScanUrl(e.target.value.slice(0, 2048))}
            placeholder="https://example.com/api/actions — optional"
            spellCheck={false}
            aria-label="Action URL to pre-scan"
            className="tabular focus-ring min-w-0 flex-1 rounded-lg border border-white/12 bg-[#05080f]/80 px-3 py-2 text-[11.5px] text-white placeholder:text-slate-600"
          />
          <button
            type="button"
            disabled={scanBusy || scanUrl.trim().length < 8}
            onClick={async () => {
              setScanBusy(true);
              setScanError(null);
              setScanResult(null);
              try {
                const res = await fetch("/api/prescan", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ url: scanUrl.trim() }),
                });
                const data = (await res.json()) as PrescanResult;
                setScanResult(data);
                if (data.error) setScanError(data.error);
              } catch {
                setScanError("Pre-scan request failed.");
              } finally {
                setScanBusy(false);
              }
            }}
            className="focus-ring inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#00F0FF]/35 bg-[#00F0FF]/10 px-3 py-2 text-[11px] font-semibold text-[#22D3EE] transition hover:bg-[#00F0FF]/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {scanBusy ? <Loader2 size={12} className="animate-spin" /> : <ScanLine size={12} />}
            {scanBusy ? "Scanning…" : "Pre-scan"}
          </button>
        </div>

        {scanError ? (
          <p className="mt-1.5 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-[#FB7185]" role="alert">
            <AlertTriangle size={12} className="mt-0.5 shrink-0" /> {scanError}
          </p>
        ) : null}

        {scanResult && !scanError ? (
          <div className="mt-2 rounded-xl border border-white/10 bg-[#05080f]/60 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald">HTTP {scanResult.status}</Badge>
              <Badge tone="slate">{scanResult.contentType ?? "unknown"}</Badge>
              <Badge tone={scanResult.hops.length > 1 ? "amber" : "slate"}>
                {scanResult.hops.length} hop{scanResult.hops.length === 1 ? "" : "s"}
              </Badge>
              {scanResult.action?.hasNext ? (
                <Badge tone={scanResult.action.sameOriginNext ? "emerald" : "amber"}>
                  chained next → {scanResult.action.nextHost ?? "?"}
                </Badge>
              ) : null}
            </div>
            {scanResult.action ? (
              <dl className="mt-2 grid grid-cols-2 gap-1.5 text-[10.5px]">
                <div>
                  <dt className="text-slate-500">type</dt>
                  <dd className="tabular text-slate-200">{scanResult.action.type ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">title</dt>
                  <dd className="truncate text-slate-200">{scanResult.action.title ?? "—"}</dd>
                </div>
              </dl>
            ) : null}
          </div>
        ) : null}
        <p className="mt-1.5 text-[9.5px] leading-relaxed text-slate-600">
          Advisory only — it never overrides the checklist you tick below. Blocked hosts surface as
          SSRF_SAFE_HOST failures.
        </p>
      </section>

      {/* Failed check summary */}
      {result.failedChecks.length > 0 ? (
        <div className="rounded-xl border border-[#F43F5E]/25 bg-[#F43F5E]/[0.05] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FB7185]">
            {result.failedChecks.length} failed gate{result.failedChecks.length === 1 ? "" : "s"}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {result.failedChecks.map((id) => (
              <Badge key={id} tone="rose">
                {id}
              </Badge>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-[#14F195]/25 bg-[#14F195]/[0.05] p-3 text-[11px] text-[#14F195]">
          <ShieldCheck size={15} /> All 14 gates passed — score {MAX_SCORE}/100.
        </div>
      )}

      {/* Summary */}
      <section>
        <div className="flex items-center justify-between gap-2">
          <SectionLabel step="2.2">Plain-English summary</SectionLabel>
          <span className={cn("tabular text-[10px]", summaryValid ? "text-slate-500" : "text-[#FB7185]")}>
            {draft.summary.trim().length}/1000 · min 30
          </span>
        </div>
        <textarea
          value={draft.summary}
          onChange={(e) => onChange({ summary: e.target.value.slice(0, 1000) })}
          rows={4}
          aria-label="Plain-English summary of the report"
          placeholder="Describe exactly what the Blink asks the user to sign, which instruction drains value, and why the origin cannot be trusted. No speculation — describe observable evidence only."
          className="focus-ring mt-2 w-full resize-y rounded-xl border border-white/12 bg-[#05080f]/80 px-3 py-2.5 text-[12.5px] leading-relaxed text-white placeholder:text-slate-600"
        />
      </section>

      {/* TX inspector */}
      <section>
        <div className="flex items-center gap-2">
          <SectionLabel step="2.3">Suspicious base64 transaction inspector</SectionLabel>
          <InfoTip text="Decoded entirely in your browser with a read-only parser. The payload is never signed, never broadcast and never uploaded anywhere." />
        </div>
        <div className="mt-2 grid gap-3 lg:grid-cols-2">
          <div>
            <textarea
              value={draft.txInput}
              onChange={(e) => decodeTx(e.target.value.slice(0, 8000))}
              rows={5}
              spellCheck={false}
              aria-label="Serialized base64 transaction"
              placeholder="AQABAgIAA… (paste serialized Legacy or v0 transaction)"
              className="tabular focus-ring w-full resize-y break-all rounded-xl border border-white/12 bg-[#05080f]/80 px-3 py-2.5 text-[11px] leading-relaxed text-slate-200 placeholder:text-slate-600"
            />
            <div className="mt-1.5 flex items-center gap-2">
              <Badge tone="slate">
                <ScanLine size={10} /> Read-only
              </Badge>
              <span className="text-[10px] text-slate-600">
                Never signed · never broadcast · never uploaded
              </span>
              {draft.txInput ? (
                <button
                  type="button"
                  onClick={() => decodeTx("")}
                  className="ml-auto text-[10px] text-slate-500 hover:text-slate-300"
                >
                  clear
                </button>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#05080f]/60 p-3">
            {txBusy ? (
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <Loader2 size={13} className="animate-spin" /> Decoding locally…
              </div>
            ) : txError ? (
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[#FB7185]">
                <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {txError}
              </p>
            ) : draft.decodedTx ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#22D3EE]">
                    Decode result
                  </p>
                  <Badge tone={draft.decodedTx.version === "v0" ? "violet" : "slate"}>
                    {draft.decodedTx.version}
                  </Badge>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-[10.5px]">
                  <div>
                    <dt className="text-slate-500">Instructions</dt>
                    <dd className="tabular text-white">{draft.decodedTx.instructionCount}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Size</dt>
                    <dd className="tabular text-white">{draft.decodedTx.byteLength} B</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Fee payer</dt>
                    <dd className="tabular break-all text-slate-200">{draft.decodedTx.feePayer ?? "—"}</dd>
                  </div>
                </dl>
                <div>
                  <p className="text-[10px] text-slate-500">Programs invoked</p>
                  <ul className="mt-1 space-y-1">
                    {draft.decodedTx.programIds.map((p) => (
                      <li key={p} className="flex items-center justify-between gap-2">
                        <span className="tabular truncate text-[10.5px] text-slate-300">{p}</span>
                        <Badge tone={isVettedProgram(p) ? "emerald" : "rose"}>{programLabel(p)}</Badge>
                      </li>
                    ))}
                    {draft.decodedTx.programIds.length === 0 ? (
                      <li className="text-[10px] text-slate-500">No programs resolved.</li>
                    ) : null}
                  </ul>
                </div>
                {draft.decodedTx.dangerousCalls.length > 0 ? (
                  <div className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 p-2">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#FB7185]">
                      <AlertTriangle size={11} /> Dangerous primitives detected
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {draft.decodedTx.dangerousCalls.map((d, i) => (
                        <li key={`${d.kind}-${i}`} className="tabular text-[10.5px] text-[#FDA4AF]">
                          {d.kind} → {d.programId}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-[10.5px] text-slate-400">
                    No SetAuthority / Approve / CloseAccount / Assign primitives found.
                  </p>
                )}
                {draft.decodedTx.truncated ? (
                  <p className="text-[10px] text-[#F59E0B]">
                    Trailing bytes after the message — payload may be padded.
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="flex h-full min-h-[120px] flex-col items-center justify-center text-center">
                <ScanLine size={22} className="mb-2 text-slate-600" />
                <p className="text-[11px] text-slate-500">
                  Paste a serialized transaction to extract program IDs, instruction count, fee payer
                  and dangerous-call flags.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Victim TX */}
      <section>
        <SectionLabel step="2.4">Reference victim transaction (optional)</SectionLabel>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
          A real, on-chain signature dramatically strengthens arbitration and unlocks the 24h fast-track
          window.
        </p>
        <input
          value={draft.victimTxSignature}
          onChange={(e) => onChange({ victimTxSignature: e.target.value.trim().slice(0, 90) })}
          spellCheck={false}
          aria-invalid={!txValid}
          aria-label="Reference victim transaction signature"
          placeholder="Base58 transaction signature (86–88 chars)"
          className={cn(
            "tabular focus-ring mt-2 w-full rounded-xl border bg-[#05080f]/80 px-3 py-2.5 text-[11.5px] text-white placeholder:text-slate-600",
            txValid ? "border-white/12" : "border-[#F43F5E]/50",
          )}
        />
        <div className="mt-1.5 min-h-[20px]">
          {!txValid ? (
            <p className="text-[10.5px] text-[#FB7185]" role="alert">
              Not a valid Base58 transaction signature.
            </p>
          ) : draft.victimTxSignature ? (
            <a
              href={scanTx(draft.victimTxSignature, cluster)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#14F195]/30 bg-[#14F195]/10 px-2.5 py-1.5 text-[10.5px] text-[#14F195] transition hover:bg-[#14F195]/20"
            >
              Verify on Sovereign Scan <ExternalLink size={11} />
            </a>
          ) : null}
        </div>
      </section>

      {/* Proof dropzone */}
      <section>
        <SectionLabel step="2.5">Screenshot / proof dropzone</SectionLabel>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
          PNG, WebP or JPG only · max 5 MB per file · up to 3 files · recommended 1200×630 or a full-page
          capture. SVG and HTML are strictly rejected. Only the SHA-256 hash and pixel dimensions are
          committed to the registry JSON.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "mt-2 rounded-xl border border-dashed p-5 text-center transition",
            dragging
              ? "border-[#00F0FF]/60 bg-[#00F0FF]/[0.06]"
              : "border-white/15 bg-white/[0.015] hover:border-white/25",
          )}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/webp,image/jpeg"
            multiple
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) void handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <Upload size={20} className="mx-auto mb-2 text-slate-500" />
          <p className="text-[11.5px] text-slate-300">
            Drop screenshots here or{" "}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="focus-ring rounded font-semibold text-[#22D3EE] underline underline-offset-2"
            >
              browse files
            </button>
          </p>
          <p className="tabular mt-1 text-[10px] text-slate-600">
            {draft.proofs.length}/{MAX_PROOFS} attached
          </p>
        </div>

        {fileError ? (
          <p className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-[#FB7185]" role="alert">
            <AlertTriangle size={12} className="mt-0.5 shrink-0" /> {fileError}
          </p>
        ) : null}

        {draft.proofs.length > 0 ? (
          <ul className="mt-2 grid gap-2 sm:grid-cols-3">
            {draft.proofs.map((p) => (
              <li key={p.sha256} className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
                <div className="flex items-start gap-2">
                  <ImageIcon size={14} className="mt-0.5 shrink-0 text-[#22D3EE]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] text-slate-200" title={p.name}>
                      {p.name}
                    </p>
                    <p className="tabular mt-0.5 text-[9.5px] text-slate-500">
                      {p.width}×{p.height} · {formatBytes(p.sizeBytes)}
                    </p>
                    <p className="tabular mt-0.5 truncate text-[9px] text-slate-600" title={p.sha256}>
                      sha256 {p.sha256.slice(0, 16)}…
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChange({ proofs: draft.proofs.filter((x) => x.sha256 !== p.sha256) })}
                    aria-label={`Remove ${p.name}`}
                    className="focus-ring rounded p-0.5 text-slate-500 hover:text-[#FB7185]"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-600">
          <AlertTriangle size={11} className="mt-0.5 shrink-0" />
          EXIF metadata warning: screenshots can embed GPS coordinates, device model and timestamps. Strip
          metadata before uploading if that matters to you — the browser cannot do it automatically.
        </p>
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
          disabled={!summaryValid || !txValid}
          onClick={onNext}
          className="focus-ring inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#00F0FF] to-[#14F195] px-4 py-2.5 text-sm font-semibold text-[#04070E] transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          Continue to bond →
        </button>
      </div>
      {!summaryValid ? (
        <p className="-mt-2 text-right text-[10px] text-slate-500">
          A summary of at least 30 characters is required.
        </p>
      ) : null}
    </div>
  );
}

function imageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable image"));
    };
    img.src = url;
  });
}

export const CHECKLIST_TOTAL = CHECKS.length;
