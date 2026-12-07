"use client";

import { cn } from "@/lib/cn";
import { Button, Kbd } from "@/components/ui";
import { ArrowLeft, ArrowRight, Compass, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type TourStep = {
  title: string;
  body: string;
  route?: string;
  selector?: string;
  hint: string;
};

const STEPS: TourStep[] = [
  {
    title: "Welcome to the Wink Open Registry",
    body: "This portal lets anyone report a malicious Solana Action / Blink with evidence, stake an honest bond, and move it through an optimistic L2 staging window before it is batched to Solana L1.",
    selector: "[data-tour='brand']",
    hint: "Everything you see tagged LIVE works today. Anything tagged VISION is a simulated preview.",
  },
  {
    title: "Step 1 — Target & Classification",
    body: "Paste the Blink URL, apex host, program ID or drainer wallet. dial.to and solana-action: wrappers are unwrapped automatically, then the 14-point inspection begins.",
    route: "/",
    selector: "[data-tour='wizard']",
    hint: "Duplicate hosts already staged or jailed trigger a corroboration notice.",
  },
  {
    title: "Step 2 — 14-Point Inspector",
    body: "Four layers worth exactly 100 points: Transport (25), Metadata (15), TX forensics (35), Simulation & reputation (25). The risk score and verdict band update live.",
    route: "/",
    selector: "[data-tour='checklist']",
    hint: "85–100 Safe · 60–84 Caution · 30–59 Watchlist · 0–29 Jailed.",
  },
  {
    title: "Step 3 — Bond & Rollup Window",
    body: "Choose your badge tier, set the bond and see the exact payout across all three verdicts. The 24/48/72h optimistic window is assigned automatically from severity and proof.",
    route: "/",
    selector: "[data-tour='bond']",
    hint: "False reports refund only 25% — the anti-griefing slash is mandatory to acknowledge.",
  },
  {
    title: "Step 4 — Sign & Submit",
    body: "You get a deterministic caseId, a SHA-256 hash of the canonical payload, and an off-chain signMessage proof. Then submit via GitHub Issue/PR or download the bundle.",
    route: "/",
    selector: "[data-tour='auth']",
    hint: "signMessage is zero gas and never approves a single asset.",
  },
  {
    title: "Live Case Queue",
    body: "Every staged report lands here with a ticking challenge countdown. Filter by status, inspect evidence, and file counter-evidence as a domain owner.",
    route: "/queue",
    selector: "[data-tour='queue']",
    hint: "The countdown is what makes the optimistic rollup adversarial — not a rubber stamp.",
  },
  {
    title: "Blink Jail & Allowlist",
    body: "The Dialect-compatible allowlist/blocklist view with raw JSON endpoints and an L1 Merkle proof verifier preview.",
    route: "/registry",
    selector: "[data-tour='registry']",
    hint: "Consumed by the Sovereign Blinks runner and the bundled extension.",
  },
  {
    title: "Epoch Rewards",
    body: "One epoch = one calendar month. Confirmed reporters accumulate weighted points, then claim $WINK plus their bond refund from a single Merkle root.",
    route: "/epochs",
    selector: "[data-tour='epochs']",
    hint: "Clearly tagged VISION — no live escrow exists yet.",
  },
];

export function TourButton() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const router = useRouter();
  const pathname = usePathname();

  const step = STEPS[index];

  const go = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(STEPS.length - 1, next));
      setIndex(clamped);
      const target = STEPS[clamped];
      if (target?.route && target.route !== pathname) router.push(target.route);
    },
    [pathname, router],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, index, go]);

  // Highlight the referenced element when the step changes.
  useEffect(() => {
    if (!open || !step?.selector) return;
    const t = setTimeout(() => {
      const el = document.querySelector<HTMLElement>(step.selector!);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-[#00F0FF]/60", "ring-offset-4", "ring-offset-[#04070E]", "rounded-xl");
      setTimeout(() => {
        el.classList.remove("ring-2", "ring-[#00F0FF]/60", "ring-offset-4", "ring-offset-[#04070E]", "rounded-xl");
      }, 2400);
    }, 420);
    return () => clearTimeout(t);
  }, [open, index, step]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIndex(0);
          setOpen(true);
        }}
        className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-2 text-xs text-slate-200 transition hover:border-[#8B5CF6]/45 hover:bg-white/10"
        aria-label="Start the guided tour"
      >
        <Compass size={14} className="text-[#A78BFA]" />
        <span className="hidden md:inline">Tour</span>
      </button>

      {open && step ? (
        <div className="fixed inset-0 z-[110]" role="dialog" aria-modal="true" aria-label="Guided tour">
          <div className="absolute inset-0 bg-[#02040a]/75 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden />
          <div className="card-glass-strong absolute bottom-4 left-1/2 w-[min(94vw,520px)] -translate-x-1/2 overflow-hidden sm:bottom-8">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#22D3EE]">
                  Guided tour · {index + 1} / {STEPS.length}
                </p>
                <h3 className="mt-0.5 text-sm font-semibold text-white">{step.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Exit tour"
                className="focus-ring rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
            <div className="px-4 py-3">
              <p className="text-xs leading-relaxed text-slate-300">{step.body}</p>
              <p className="mt-2 rounded-md border border-[#8B5CF6]/25 bg-[#8B5CF6]/[0.08] px-2.5 py-1.5 text-[10px] leading-relaxed text-[#C4B5FD]">
                {step.hint}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-white/[0.02] px-4 py-3">
              <div className="flex items-center gap-1.5">
                {STEPS.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`Go to tour step ${i + 1}`}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      i === index ? "w-5 bg-[#00F0FF]" : "w-1.5 bg-white/20 hover:bg-white/40",
                    )}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1 text-[10px] text-slate-500 sm:flex">
                  <Kbd>←</Kbd>
                  <Kbd>→</Kbd>
                  <Kbd>Esc</Kbd>
                </span>
                <Button variant="ghost" disabled={index === 0} onClick={() => go(index - 1)} className="px-2 py-1.5 text-xs">
                  <ArrowLeft size={13} />
                </Button>
                {index === STEPS.length - 1 ? (
                  <Button onClick={() => setOpen(false)} className="px-3 py-1.5 text-xs">
                    Start reporting
                  </Button>
                ) : (
                  <Button onClick={() => go(index + 1)} className="px-3 py-1.5 text-xs">
                    Next <ArrowRight size={13} />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
