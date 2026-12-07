"use client";

import { CLUSTERS } from "@/lib/constants";
import { cn } from "@/lib/cn";
import { useCluster } from "@/store/use-cases";
import { TipModal } from "@/components/tip-modal";
import { TourButton } from "@/components/tour";
import { WalletButton } from "@/components/wallet-button";
import { Badge } from "@/components/ui";
import { Coffee, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const TABS = [
  { href: "/", label: "Submit Red Flag", short: "Submit" },
  { href: "/queue", label: "Live Case Queue (L2)", short: "Queue" },
  { href: "/registry", label: "Blink Jail & Allowlist", short: "Registry" },
  { href: "/epochs", label: "Epoch #1 Rewards", short: "Epochs" },
  { href: "/docs", label: "Schema Docs", short: "Docs" },
] as const;

export function TopNav() {
  const pathname = usePathname();
  const [cluster, setCluster] = useCluster();
  const [tipOpen, setTipOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [pathname]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#04070E]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-3 sm:px-5">
          <Link href="/" data-tour="brand" className="focus-ring group flex min-w-0 items-center gap-2.5 rounded-md">
            <span className="relative grid size-8 shrink-0 place-items-center rounded-lg border border-[#00F0FF]/30 bg-gradient-to-br from-[#00F0FF]/20 to-[#8B5CF6]/15">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M3 8.5C6.5 8.5 9 11 12 11s5.5-2.5 9-2.5" stroke="#00F0FF" strokeWidth="1.7" strokeLinecap="round" />
                <path d="M7 15.5c2.5 0 3.6-1.4 5-1.4s2.5 1.4 5 1.4" stroke="#14F195" strokeWidth="1.7" strokeLinecap="round" />
                <circle cx="12" cy="4" r="1.4" fill="#8B5CF6" />
              </svg>
              <span className="absolute inset-0 rounded-lg opacity-0 transition group-hover:opacity-100 group-hover:shadow-[0_0_18px_-2px_rgba(0,240,255,0.7)]" />
            </span>
            <span className="hidden min-w-0 flex-col leading-none sm:flex">
              <span className="truncate text-[13px] font-bold tracking-tight text-white">WINK REGISTRY</span>
              <span className="tabular mt-1 text-[9px] uppercase tracking-[0.2em] text-slate-500">
                Open Security Feed
              </span>
            </span>
          </Link>

          <Badge tone="cyan" className="hidden lg:inline-flex">
            v1.0 · Community Security
          </Badge>

          <nav className="ml-1 hidden items-center gap-0.5 xl:flex" aria-label="Primary">
            {TABS.map((tab) => {
              const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "focus-ring relative rounded-md px-2.5 py-1.5 text-[12px] font-medium transition",
                    active ? "text-white" : "text-slate-400 hover:text-slate-100",
                  )}
                >
                  {tab.label}
                  {active ? (
                    <span className="absolute inset-x-2 -bottom-[13px] h-px bg-gradient-to-r from-[#00F0FF] to-[#14F195]" />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <div
              className="flex items-center rounded-lg border border-white/12 bg-white/[0.03] p-0.5"
              role="group"
              aria-label="Cluster selection"
            >
              {CLUSTERS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCluster(c)}
                  aria-pressed={cluster === c}
                  className={cn(
                    "tabular focus-ring rounded-md px-1.5 py-1 text-[10px] transition sm:px-2",
                    cluster === c
                      ? c === "devnet"
                        ? "bg-[#F59E0B]/20 text-[#F59E0B]"
                        : "bg-[#14F195]/15 text-[#14F195]"
                      : "text-slate-500 hover:text-slate-300",
                  )}
                >
                  {c === "mainnet-beta" ? "MAINNET" : "DEVNET"}
                </button>
              ))}
            </div>

            <TourButton />

            <button
              type="button"
              onClick={() => setTipOpen(true)}
              className="focus-ring hidden items-center gap-1.5 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-2.5 py-2 text-xs font-medium text-[#F59E0B] transition hover:bg-[#F59E0B]/20 sm:inline-flex"
            >
              <Coffee size={14} />
              <span className="hidden lg:inline">Buy Me a Coffee</span>
            </button>

            <WalletButton />

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="focus-ring rounded-lg border border-white/12 p-2 text-slate-300 transition hover:bg-white/10 xl:hidden"
            >
              {mobileOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div className="border-t border-white/10 bg-[#04070E]/98 px-3 py-2 xl:hidden">
            <nav className="grid gap-0.5" aria-label="Mobile">
              {TABS.map((tab) => {
                const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={cn(
                      "focus-ring flex items-center justify-between rounded-lg px-3 py-2.5 text-sm",
                      active ? "bg-white/[0.07] text-white" : "text-slate-300 hover:bg-white/[0.04]",
                    )}
                  >
                    {tab.label}
                    {active ? <span className="size-1.5 rounded-full bg-[#00F0FF]" /> : null}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setTipOpen(true);
                }}
                className="focus-ring mt-1 flex items-center gap-2 rounded-lg border border-[#F59E0B]/25 bg-[#F59E0B]/10 px-3 py-2.5 text-sm text-[#F59E0B] sm:hidden"
              >
                <Coffee size={15} /> Buy Me a Coffee (Solana)
              </button>
            </nav>
          </div>
        ) : null}
      </header>

      <TipModal open={tipOpen} onClose={() => setTipOpen(false)} />

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#04070E]/95 backdrop-blur-xl xl:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-between px-2">
          {TABS.map((tab) => {
            const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "focus-ring flex flex-1 flex-col items-center gap-1 px-1 py-2 text-[9px] font-medium uppercase tracking-wider transition",
                  active ? "text-[#00F0FF]" : "text-slate-500",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    active ? "bg-[#00F0FF] shadow-[0_0_8px_#00F0FF]" : "bg-white/15",
                  )}
                />
                {tab.short}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
