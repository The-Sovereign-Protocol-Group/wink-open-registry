"use client";

import { CopyButton } from "@/components/ui";
import { cn } from "@/lib/cn";

export function CodeBlock({
  code,
  language = "json",
  title,
  className,
  maxHeight = "none",
}: {
  code: string;
  language?: string;
  title?: string;
  className?: string;
  maxHeight?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-white/10 bg-[#05080f]", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-white/8 px-3 py-1.5">
        <span className="tabular text-[9px] uppercase tracking-[0.14em] text-slate-500">
          {title ?? language}
        </span>
        <CopyButton value={code} label="Copy" />
      </div>
      <pre
        className="tabular overflow-auto px-3 py-2.5 text-[10px] leading-relaxed text-slate-300"
        style={{ maxHeight }}
      >
        {code}
      </pre>
    </div>
  );
}
