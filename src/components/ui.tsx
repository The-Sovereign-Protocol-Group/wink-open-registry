"use client";

import { cn } from "@/lib/cn";
import { Check, Copy, Info } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

/* ------------------------------------------------------------------ Badge */

export type Tone = "emerald" | "amber" | "violet" | "rose" | "cyan" | "slate";

const TONE: Record<Tone, string> = {
  emerald: "text-[#14F195] border-[#14F195]/30 bg-[#14F195]/10",
  amber: "text-[#F59E0B] border-[#F59E0B]/30 bg-[#F59E0B]/10",
  violet: "text-[#A78BFA] border-[#8B5CF6]/35 bg-[#8B5CF6]/12",
  rose: "text-[#FB7185] border-[#F43F5E]/35 bg-[#F43F5E]/12",
  cyan: "text-[#22D3EE] border-[#00F0FF]/35 bg-[#00F0FF]/10",
  slate: "text-slate-300 border-white/15 bg-white/[0.04]",
};

export function Badge({
  children,
  tone = "slate",
  className,
  mono = true,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
  mono?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
        mono && "tabular",
        TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Dot({ tone = "cyan" }: { tone?: Tone }) {
  const color =
    tone === "emerald"
      ? "#14F195"
      : tone === "amber"
        ? "#F59E0B"
        : tone === "rose"
          ? "#F43F5E"
          : tone === "violet"
            ? "#8B5CF6"
            : tone === "slate"
              ? "#94A3B8"
              : "#00F0FF";
  return (
    <span
      aria-hidden
      className="inline-block size-1.5 shrink-0 rounded-full"
      style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
    />
  );
}

/** Mandatory honesty badges used across the portal. */
export function LiveBadge({ className }: { className?: string }) {
  return (
    <Badge tone="emerald" className={className}>
      <Dot tone="emerald" /> Live
    </Badge>
  );
}

export function VisionBadge({ className }: { className?: string }) {
  return (
    <Badge tone="violet" className={className}>
      Vision / Simulated Preview
    </Badge>
  );
}

/* ----------------------------------------------------------------- Button */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "emerald";

export function Button({
  children,
  variant = "primary",
  className,
  loading,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  loading?: boolean;
}) {
  const styles: Record<ButtonVariant, string> = {
    primary:
      "bg-gradient-to-r from-[#00F0FF] to-[#14F195] text-[#04070E] font-semibold hover:brightness-110 shadow-[0_0_24px_-6px_rgba(0,240,255,0.55)]",
    secondary:
      "bg-white/[0.06] text-slate-100 border border-white/12 hover:bg-white/10",
    ghost: "text-slate-300 hover:text-white hover:bg-white/[0.06]",
    danger:
      "bg-[#F43F5E]/15 text-[#FB7185] border border-[#F43F5E]/35 hover:bg-[#F43F5E]/25",
    emerald:
      "bg-[#14F195]/15 text-[#14F195] border border-[#14F195]/35 hover:bg-[#14F195]/25",
  };

  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        "focus-ring inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45",
        styles[variant],
        className,
      )}
    >
      {loading ? (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------- CopyButton */

export function CopyButton({
  value,
  label = "Copy",
  className,
  size = 14,
}: {
  value: string;
  label?: string;
  className?: string;
  size?: number;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* noop */
      }
      document.body.removeChild(ta);
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  }, [value]);

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copied" : label}
      title={copied ? "Copied!" : label}
      className={cn(
        "focus-ring inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-slate-300 transition hover:bg-white/10 hover:text-white",
        copied && "border-[#14F195]/40 text-[#14F195]",
        className,
      )}
    >
      {copied ? <Check size={size} /> : <Copy size={size} />}
      <span className="hidden sm:inline">{copied ? "Copied" : label}</span>
    </button>
  );
}

/* ------------------------------------------------------------------- Mono */

export function Mono({
  children,
  className,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn("tabular text-[11px] tracking-tight", className)}
    >
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- Tooltip */

export function InfoTip({ text }: { text: string }) {
  const id = useId();
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-describedby={id}
        className="focus-ring rounded-full text-slate-500 transition hover:text-[#22D3EE]"
      >
        <Info size={13} aria-hidden />
      </button>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-56 -translate-x-1/2 rounded-lg border border-white/12 bg-[#07070D] px-3 py-2 text-[11px] leading-relaxed text-slate-300 opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ Modal */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previousActive = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      cancelAnimationFrame(raf);
      previousActive?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const width = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-3xl",
    xl: "max-w-5xl",
  }[size];

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-[#02040a]/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "card-glass-strong relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl",
          width,
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-base font-semibold text-white">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="focus-ring -mr-1 shrink-0 rounded-md p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <footer className="border-t border-white/10 bg-white/[0.02] px-5 py-3">{footer}</footer>
        ) : null}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Section */

export function SectionLabel({
  children,
  step,
  className,
}: {
  children: React.ReactNode;
  step?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {step ? (
        <span className="tabular grid size-5 place-items-center rounded border border-[#00F0FF]/30 bg-[#00F0FF]/10 text-[10px] font-bold text-[#22D3EE]">
          {step}
        </span>
      ) : null}
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        {children}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------- Progress */

export function ScoreRing({
  score,
  size = 88,
  stroke = 7,
  color = "#00F0FF",
}: {
  score: number;
  size?: number;
  stroke?: number;
  color?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, score)) / 100) * c;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Risk score ${score} of 100`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dashoffset 500ms ease, stroke 300ms ease", filter: `drop-shadow(0 0 6px ${color}66)` }}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        className="tabular"
        fill="#fff"
        fontSize={size * 0.27}
        fontWeight={700}
      >
        {score}
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ Kbd */

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="tabular rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-slate-300">
      {children}
    </kbd>
  );
}
