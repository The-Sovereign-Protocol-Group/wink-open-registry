"use client";

import { CATEGORIES, CLUSTERS, SEVERITIES, TARGET_TYPES } from "@/lib/constants";
import { cn } from "@/lib/cn";
import {
  canonicalHostFromInput,
  homographSignals,
  isValidPubkey,
} from "@/lib/validation";
import { scanAccount } from "@/lib/scan";
import type { Cluster, RegistryCase, Severity, TargetType, ThreatCategory } from "@/lib/types";
import { Badge, InfoTip, SectionLabel } from "@/components/ui";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Link2,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

export type TargetDraft = {
  type: TargetType;
  raw: string;
  cluster: Cluster;
  category: ThreatCategory | null;
  severity: Severity;
};

export function StepTarget({
  draft,
  onChange,
  existingCases,
  onNext,
}: {
  draft: TargetDraft;
  onChange: (patch: Partial<TargetDraft>) => void;
  existingCases: RegistryCase[];
  onNext: () => void;
}) {
  const [touched, setTouched] = useState(false);

  const parsed = useMemo(() => {
    if (!draft.raw.trim()) return null;
    if (draft.type === "program_id" || draft.type === "drainer_wallet") {
      const value = draft.raw.trim();
      if (isValidPubkey(value)) {
        return { host: value, url: null, note: "Valid Base58 address" as string | null, error: null };
      }
      return { host: value, url: null, note: null, error: "Not a valid Base58 Solana address (32–44 chars)." };
    }
    const res = canonicalHostFromInput(draft.raw);
    if (!res) return { host: "", url: null, note: null, error: "Could not parse this into a host or Action URL." };
    return { host: res.host, url: res.url, note: res.note, error: null };
  }, [draft.raw, draft.type]);

  const duplicate = useMemo(() => {
    if (!parsed?.host) return null;
    const key = parsed.host.toLowerCase();
    return (
      existingCases.find((c) => {
        const t = c.target;
        if (t.host.toLowerCase() === key) return true;
        if (t.url && parsed.url && t.url === parsed.url) return true;
        return false;
      }) ?? null
    );
  }, [existingCases, parsed]);

  const homograph = useMemo(
    () => (parsed?.host ? homographSignals(parsed.host) : []),
    [parsed],
  );

  // A duplicate is never a blocker — it switches the submission into corroboration mode.
  const valid = Boolean(parsed?.host) && !parsed?.error && Boolean(draft.category);

  const iconFor = (t: TargetType) =>
    t === "blink_url" ? Link2 : t === "apex_host" ? Globe : t === "program_id" ? ShieldAlert : Wallet;

  return (
    <div className="space-y-7">
      {/* Target type */}
      <section>
        <SectionLabel step="1.1">What are you reporting?</SectionLabel>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {TARGET_TYPES.map((t) => {
            const Icon = iconFor(t.value);
            const active = draft.type === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => onChange({ type: t.value, raw: "" })}
                aria-pressed={active}
                className={cn(
                  "focus-ring group flex items-start gap-3 rounded-xl border p-3 text-left transition",
                  active
                    ? "border-[#00F0FF]/45 bg-[#00F0FF]/[0.07] shadow-[0_0_24px_-10px_rgba(0,240,255,0.7)]"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border",
                    active
                      ? "border-[#00F0FF]/40 bg-[#00F0FF]/15 text-[#22D3EE]"
                      : "border-white/10 bg-white/[0.04] text-slate-400",
                  )}
                >
                  <Icon size={15} />
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-[13px] font-semibold", active ? "text-white" : "text-slate-200")}>
                    {t.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">{t.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Target input + cluster */}
      <section className="grid gap-4 lg:grid-cols-[1fr_auto]">
        <div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="target-input"
              className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400"
            >
              Target
            </label>
            <InfoTip text="We unwrap dial.to/?action= and solana-action: prefixes, lower-case the host, strip credentials and normalise IDN punycode." />
          </div>
          <div
            className={cn(
              "mt-1.5 flex items-center gap-2 rounded-xl border bg-[#05080f]/80 px-3 py-2.5 transition",
              parsed?.error && touched
                ? "border-[#F43F5E]/50"
                : duplicate
                  ? "border-[#F59E0B]/40"
                  : parsed?.host
                    ? "border-[#14F195]/40"
                    : "border-white/12",
            )}
          >
            <span className="tabular text-[11px] text-slate-500">λ</span>
            <input
              id="target-input"
              value={draft.raw}
              onChange={(e) => onChange({ raw: e.target.value.slice(0, 2048) })}
              onBlur={() => setTouched(true)}
              placeholder={TARGET_TYPES.find((t) => t.value === draft.type)?.placeholder}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={Boolean(touched && parsed?.error)}
              aria-describedby="target-help"
              className="tabular min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-slate-600"
            />
            {parsed?.host && !parsed.error ? (
              <CheckCircle2 size={15} className="shrink-0 text-[#14F195]" aria-label="Target parsed" />
            ) : null}
          </div>
          <div id="target-help" className="mt-1.5 min-h-[18px] space-y-1">
            {touched && parsed?.error ? (
              <p className="text-[11px] text-[#FB7185]" role="alert">
                {parsed.error}
              </p>
            ) : parsed?.host ? (
              <p className="tabular truncate text-[11px] text-slate-400">
                Canonical: <span className="text-[#22D3EE]">{parsed.host}</span>
                {parsed.note ? <span className="text-slate-600"> · {parsed.note}</span> : null}
              </p>
            ) : (
              <p className="text-[11px] text-slate-600">
                Paste any format — we normalise it for you.
              </p>
            )}
          </div>
        </div>

        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Cluster
          </span>
          <div className="mt-1.5 flex rounded-xl border border-white/12 bg-white/[0.03] p-0.5">
            {CLUSTERS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange({ cluster: c })}
                aria-pressed={draft.cluster === c}
                className={cn(
                  "tabular focus-ring rounded-lg px-3 py-2 text-[11px] transition",
                  draft.cluster === c
                    ? "bg-white/[0.09] text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-300",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Live signals */}
      {parsed?.host ? (
        <div className="space-y-2">
          {duplicate ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/[0.07] p-3">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#F59E0B]" />
              <div className="min-w-0 text-[11px] leading-relaxed">
                <p className="font-semibold text-[#F59E0B]">
                  Already reported — corroboration mode
                </p>
                <p className="mt-0.5 text-slate-300">
                  <span className="tabular">{duplicate.caseId}</span> targets this host and is currently{" "}
                  <span className="uppercase">{duplicate.status.replace(/_/g, " ")}</span>. Your report will
                  be appended as corroborating evidence and strengthens the arbitration case instead of
                  creating a duplicate.
                </p>
              </div>
            </div>
          ) : null}

          {homograph.length > 0 ? (
            <div className="rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/[0.07] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C4B5FD]">
                <ShieldAlert size={13} /> Homograph heuristics triggered
              </p>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {homograph.map((h) => (
                  <li key={h}>
                    <Badge tone="violet">{h}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {(draft.type === "program_id" || draft.type === "drainer_wallet") && isValidPubkey(parsed.host) ? (
            <a
              href={scanAccount(parsed.host, draft.cluster)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-white/10"
            >
              Verify on Sovereign Scan <ExternalLink size={11} />
            </a>
          ) : null}
        </div>
      ) : null}

      {/* Threat category */}
      <section>
        <SectionLabel step="1.2">Threat category</SectionLabel>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => {
            const active = draft.category === c.value;
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => onChange({ category: c.value })}
                aria-pressed={active}
                className={cn(
                  "focus-ring rounded-xl border p-3 text-left transition",
                  active
                    ? "border-[#F43F5E]/40 bg-[#F43F5E]/[0.08]"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]",
                )}
              >
                <span className={cn("block text-[12px] font-semibold", active ? "text-white" : "text-slate-200")}>
                  {c.label}
                </span>
                <span className="mt-1 block text-[10px] leading-relaxed text-slate-500">{c.blurb}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Severity */}
      <section>
        <SectionLabel step="1.3">Severity</SectionLabel>
        <div className="mt-3 flex flex-wrap gap-2">
          {SEVERITIES.map((s) => {
            const active = draft.severity === s.value;
            const tone =
              s.value === "critical"
                ? "border-[#F43F5E]/50 bg-[#F43F5E]/12 text-[#FB7185]"
                : s.value === "high"
                  ? "border-[#F59E0B]/50 bg-[#F59E0B]/12 text-[#F59E0B]"
                  : s.value === "medium"
                    ? "border-[#8B5CF6]/50 bg-[#8B5CF6]/12 text-[#C4B5FD]"
                    : "border-[#00F0FF]/50 bg-[#00F0FF]/12 text-[#22D3EE]";
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => onChange({ severity: s.value })}
                aria-pressed={active}
                className={cn(
                  "focus-ring rounded-lg border px-4 py-2 text-xs font-semibold transition",
                  active ? tone : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07]",
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
          Severity drives the optimistic challenge window, the Epoch reward weight (×3.0 critical →
          ×1.0 low) and the jail-list priority.
        </p>
      </section>

      <div className="flex items-center justify-between gap-3 border-t border-white/8 pt-4">
        <p className="text-[10px] text-slate-500">
          {valid ? "Target and classification are complete." : "Select a category and enter a valid target to continue."}
        </p>
        <button
          type="button"
          disabled={!valid}
          onClick={() => {
            setTouched(true);
            onNext();
          }}
          className="focus-ring inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#00F0FF] to-[#14F195] px-4 py-2.5 text-sm font-semibold text-[#04070E] transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          Continue to inspection →
        </button>
      </div>
    </div>
  );
}
