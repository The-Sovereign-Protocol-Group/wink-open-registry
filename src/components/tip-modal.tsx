"use client";

import { scanAccount } from "@/lib/scan";
import { TIP_ADDRESS } from "@/lib/constants";
import { cn, formatSol, truncateMiddle } from "@/lib/cn";
import { Button, CopyButton, Modal, Mono } from "@/components/ui";
import { Coffee, ExternalLink, QrCode } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const PRESETS = [0.05, 0.1, 0.25, 1] as const;

/** Solana Pay transfer-request URL (wallet deep-link compatible). */
export function solanaPayUrl(amountSol: number, note: string): string {
  const params = new URLSearchParams();
  params.set("amount", amountSol.toFixed(amountSol < 0.1 ? 3 : 2));
  params.set("spl-token", "So11111111111111111111111111111111111111112");
  params.set("label", "Wink Open Registry");
  if (note.trim()) params.set("message", note.trim().slice(0, 120));
  return `solana:${TIP_ADDRESS}?${params.toString()}`;
}

export function TipModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(0.1);
  const [custom, setCustom] = useState("");
  const [note, setNote] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);

  const effectiveAmount = useMemo(() => {
    const parsed = Number.parseFloat(custom);
    if (custom.trim() && Number.isFinite(parsed) && parsed > 0) return Math.min(parsed, 100);
    return amount;
  }, [amount, custom]);

  const payUrl = useMemo(() => solanaPayUrl(effectiveAmount, note), [effectiveAmount, note]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setQrError(null);
    import("qrcode")
      .then((mod) =>
        (mod.default ?? (mod as unknown as { toDataURL: typeof mod.default.toDataURL })).toDataURL(payUrl, {
          errorCorrectionLevel: "M",
          margin: 1,
          width: 320,
          color: { dark: "#04070E", light: "#FFFFFF" },
        }),
      )
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        if (!cancelled) setQrError("QR renderer unavailable — use the copy button instead.");
      });
    return () => {
      cancelled = true;
    };
  }, [open, payUrl]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buy Me a Coffee (Solana)"
      subtitle="Tips fund registry operations, guardian arbitration and public SPL proof hosting. No wallet connection required — scan or copy the address."
      size="md"
    >
      <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
        <div className="mx-auto w-fit">
          <div className="rounded-xl border border-white/12 bg-white p-2.5 shadow-[0_0_40px_-12px_rgba(0,240,255,0.6)]">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qr}
                alt={`Solana Pay QR code for ${formatSol(effectiveAmount)} to ${TIP_ADDRESS}`}
                width={176}
                height={176}
                className="block size-[176px]"
              />
            ) : (
              <div className="grid size-[176px] place-items-center text-center text-[10px] text-slate-500">
                <div>
                  <QrCode size={26} className="mx-auto mb-2 text-slate-400" />
                  {qrError ?? "Rendering Solana Pay QR…"}
                </div>
              </div>
            )}
          </div>
          <p className="mt-2 text-center text-[10px] uppercase tracking-[0.14em] text-slate-500">
            Solana Pay · Mainnet
          </p>
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Recipient address
            </label>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
              <Mono className="min-w-0 flex-1 truncate text-slate-200" title={TIP_ADDRESS}>
                {truncateMiddle(TIP_ADDRESS, 10, 8)}
              </Mono>
              <CopyButton value={TIP_ADDRESS} />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Amount
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setAmount(p);
                    setCustom("");
                  }}
                  aria-pressed={!custom.trim() && amount === p}
                  className={cn(
                    "tabular focus-ring rounded-md border px-2.5 py-1.5 text-[11px] transition",
                    !custom.trim() && amount === p
                      ? "border-[#00F0FF]/50 bg-[#00F0FF]/15 text-[#22D3EE]"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]",
                  )}
                >
                  {p} SOL
                </button>
              ))}
              <input
                inputMode="decimal"
                value={custom}
                onChange={(e) => setCustom(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="custom"
                aria-label="Custom tip amount in SOL"
                className="tabular focus-ring w-20 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[11px] text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tip-note"
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400"
            >
              Note (optional)
            </label>
            <input
              id="tip-note"
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 120))}
              maxLength={120}
              placeholder="gm, keep the registry open"
              className="focus-ring w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={payUrl}
              className="focus-ring inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#00F0FF] px-4 py-2.5 text-sm font-semibold text-[#04070E] transition hover:brightness-110"
            >
              <Coffee size={15} />
              Send {formatSol(effectiveAmount)}
            </a>
            <a
              href={scanAccount(TIP_ADDRESS, "mainnet-beta")}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-2.5 text-xs text-slate-200 transition hover:bg-white/10"
            >
              Sovereign Scan <ExternalLink size={13} />
            </a>
            <Button variant="ghost" onClick={onClose} className="text-xs">
              Close
            </Button>
          </div>

          <p className="text-[10px] leading-relaxed text-slate-500">
            Deep links open your installed Solana wallet app. The QR encodes a
            standard Solana Pay transfer request — it never asks for a signature
            beyond the transfer itself.
          </p>
        </div>
      </div>
    </Modal>
  );
}
