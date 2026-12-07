import { SubmissionWizard } from "@/components/wizard/wizard";
import { Badge, Dot, LiveBadge, SectionLabel, VisionBadge } from "@/components/ui";
import { BRAND_QUOTE, GITHUB_REPO } from "@/lib/constants";
import { getRegistry } from "@/lib/registry-server";
import {
  Activity,
  ArrowUpRight,
  Fingerprint,
  Gavel,
  Github,
  LockKeyhole,
  ScanLine,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Submit a Red Flag",
  description:
    "Report a malicious Solana Action or Blink: 14-point inspection, honest bond, optimistic L2 window, off-chain Ed25519 proof.",
};

const LIVE_FEATURES = [
  "Target URL validator + dial.to / solana-action: unwrapping",
  "14-Point checklist scorer (0–100) with verdict bands",
  "Local read-only base64 TX decoder",
  "Ed25519 off-chain signMessage proof (0 gas, 0 approvals)",
  "Canonical JSON generator + SHA-256 case hash",
  "One-click evidence bundle download",
  "Pre-filled GitHub Issue / PR launcher",
];

const VISION_FEATURES = [
  "On-chain Wink Escrow SOL bond PDA",
  "Automated L2 optimistic rollup relay",
  "Batched L1 Merkle root anchoring",
  "$WINK monthly epoch claims",
  "Token-2022 Soulbound badge NFTs",
];

export default async function SubmitPage() {
  const snapshot = await getRegistry();
  const jailed = snapshot.data.malicious.length;
  const trusted = snapshot.data.trusted.length;

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent p-5 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[#00F0FF]/10 blur-3xl"
        />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="cyan">Community Security Portal · v1.0</Badge>
            <Badge tone="slate">
              <Dot tone="emerald" /> GitOps · zero database
            </Badge>
            <Badge tone={snapshot.live ? "emerald" : "amber"}>
              {snapshot.live ? "registry.json live from GitHub" : "DEMO / PREVIEW snapshot"}
            </Badge>
          </div>

          <h1 className="mt-4 max-w-3xl text-2xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl">
            Report a malicious Blink before it{" "}
            <span className="text-gradient-brand">drains another wallet</span>.
          </h1>
          <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-slate-400 sm:text-sm">
            Anyone can submit a Red Flag case. A 14-point inspector scores the target, you stake an honest
            bond, and the report moves through a {`24–72`}h optimistic challenge window before it is batched
            into a single Solana L1 Merkle root. Owners get counter-evidence rights; griefers get slashed.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "Trusted hosts", value: trusted, tone: "emerald" as const, icon: LockKeyhole },
              { label: "Jailed hosts", value: jailed, tone: "rose" as const, icon: ShieldAlert },
              { label: "Gates / case", value: 14, tone: "cyan" as const, icon: ScanLine },
              { label: "Window", value: "24–72h", tone: "violet" as const, icon: Activity },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-white/8 bg-[#05080f]/60 px-3 py-2.5">
                <div className="flex items-center gap-1.5">
                  <s.icon size={11} className="text-slate-500" />
                  <p className="text-[9.5px] uppercase tracking-[0.14em] text-slate-500">{s.label}</p>
                </div>
                <p className="tabular mt-1 text-lg font-bold text-white">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link
              href="/queue"
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-2 text-xs text-slate-200 transition hover:bg-white/10"
            >
              <Gavel size={13} /> Live Case Queue
            </Link>
            <Link
              href="/registry"
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-2 text-xs text-slate-200 transition hover:bg-white/10"
            >
              <Fingerprint size={13} /> Jail &amp; Allowlist
            </Link>
            <a
              href={`https://github.com/${GITHUB_REPO}`}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/10"
            >
              <Github size={13} /> {GITHUB_REPO} <ArrowUpRight size={11} />
            </a>
          </div>
        </div>
      </section>

      {/* Transparency */}
      <section aria-label="Build stage transparency">
        <SectionLabel>Build-stage transparency</SectionLabel>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-[#14F195]/22 bg-[#14F195]/[0.04] p-4">
            <div className="flex items-center gap-2">
              <LiveBadge />
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#14F195]">
                Working today
              </p>
            </div>
            <ul className="mt-2.5 grid gap-1.5">
              {LIVE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-300">
                  <Dot tone="emerald" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/[0.05] p-4">
            <div className="flex items-center gap-2">
              <VisionBadge />
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C4B5FD]">
                Simulated preview · no mainnet bond charged yet
              </p>
            </div>
            <ul className="mt-2.5 grid gap-1.5">
              {VISION_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-400">
                  <Dot tone="violet" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Wizard */}
      <section aria-label="Red flag submission wizard">
        <SectionLabel step="→">Multi-step submission wizard</SectionLabel>
        <div className="mt-3">
          <SubmissionWizard />
        </div>
      </section>

      {/* Sidebar-ish facts */}
      <section className="grid gap-3 md:grid-cols-3">
        {[
          {
            title: "Why a bond?",
            body: "A bond makes false reports costly. Confirmed malicious reports return 75–90% depending on badge tier; confirmed griefing returns only 25%.",
            tone: "cyan",
          },
          {
            title: "Why a window?",
            body: "Optimistic rollups assume innocence. The owner gets 24–72h to submit counter-evidence and a counter-bond before the verdict is anchored.",
            tone: "violet",
          },
          {
            title: "Why GitOps?",
            body: "Every verdict is a JSON file in a public repo. No private database, no gatekeeper — fork it, replay it, audit it with git blame.",
            tone: "emerald",
          },
        ].map((c) => (
          <article key={c.title} className="card-glass p-4">
            <p className="text-[12px] font-semibold text-white">{c.title}</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{c.body}</p>
          </article>
        ))}
      </section>

      <blockquote className="border-l-2 border-[#8B5CF6]/40 pl-4 text-[11.5px] italic leading-relaxed text-slate-500">
        {BRAND_QUOTE}
      </blockquote>
    </div>
  );
}
