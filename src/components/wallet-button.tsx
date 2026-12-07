"use client";

import { scanAccount } from "@/lib/scan";
import { truncateMiddle } from "@/lib/cn";
import { useCluster } from "@/store/use-cases";
import { useWallet } from "@solana/wallet-adapter-react";
import { ExternalLink, LogOut, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export function WalletButton() {
  const { publicKey, connected, connecting, disconnect, select, wallets, wallet } = useWallet();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [cluster] = useCluster();
  // The panel is rendered in a portal on document.body, so it is NOT a DOM
  // descendant of the trigger. Track both, otherwise the outside-click handler
  // fires on the very first click inside the modal and closes it instantly.
  const triggerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const address = publicKey?.toBase58() ?? null;

  return (
    <div ref={triggerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="focus-ring inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-100 transition hover:border-[#00F0FF]/40 hover:bg-white/10"
      >
        <Wallet size={14} className={connected ? "text-[#14F195]" : "text-[#22D3EE]"} />
        <span className="tabular hidden sm:inline">
          {connected && address ? truncateMiddle(address, 4, 4) : connecting ? "Connecting…" : "Connect Wallet"}
        </span>
        <span className="tabular sm:hidden">{connected && address ? truncateMiddle(address, 3, 3) : "Wallet"}</span>
      </button>

      {open && mounted
        ? createPortal(
            <div className="fixed inset-0 z-[95]" role="presentation">
              <div className="absolute inset-0 bg-[#02040a]/70 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden />
              <div
                ref={panelRef}
                role="dialog"
                aria-label="Wallet connection"
                className="card-glass-strong absolute left-1/2 top-24 z-10 w-[min(92vw,380px)] -translate-x-1/2 overflow-hidden"
              >
                <div className="border-b border-white/10 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Connect a wallet
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Used only for off-chain signMessage proof. Zero gas, zero approvals.
                  </p>
                </div>

                {connected && address ? (
                  <div className="space-y-3 p-4">
                    <div className="rounded-lg border border-[#14F195]/25 bg-[#14F195]/[0.07] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#14F195]">Connected</p>
                      <p className="tabular mt-0.5 break-all text-xs text-white">{address}</p>
                      {wallet ? <p className="mt-1 text-[10px] text-slate-400">{wallet.adapter.name}</p> : null}
                    </div>
                    <div className="flex gap-2">
                      <a
                        href={scanAccount(address, cluster)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="focus-ring inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-2 text-xs text-slate-200 hover:bg-white/10"
                      >
                        Sovereign Scan <ExternalLink size={12} />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          void disconnect();
                          setOpen(false);
                        }}
                        className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-2 text-xs text-slate-300 hover:bg-white/10"
                      >
                        <LogOut size={12} /> Disconnect
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-2">
                    {wallets.length === 0 ? (
                      <div className="px-3 py-6 text-center">
                        <p className="text-xs text-slate-300">No wallet extension detected.</p>
                        <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                          Install Phantom, Solflare or Backpack. You can still submit a fully
                          unsigned draft and use GitHub-only authentication.
                        </p>
                        <div className="mt-3 flex flex-wrap justify-center gap-2">
                          {[
                            { name: "Phantom", href: "https://phantom.app" },
                            { name: "Solflare", href: "https://solflare.com" },
                            { name: "Backpack", href: "https://backpack.app" },
                          ].map((w) => (
                            <a
                              key={w.name}
                              href={w.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="focus-ring rounded-md border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-white/10"
                            >
                              {w.name} ↗
                            </a>
                          ))}
                        </div>
                      </div>
                    ) : (
                      wallets.map((w) => (
                        <button
                          key={w.adapter.name}
                          type="button"
                          onClick={() => {
                            select(w.adapter.name);
                            setOpen(false);
                          }}
                          className="focus-ring flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs text-slate-200 transition hover:bg-white/[0.07]"
                        >
                          {w.adapter.icon ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={w.adapter.icon} alt="" width={20} height={20} className="rounded" />
                          ) : (
                            <Wallet size={18} className="text-slate-400" />
                          )}
                          <span className="flex-1">{w.adapter.name}</span>
                          <span className="text-[10px] text-slate-500">Detected</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
