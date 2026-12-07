"use client";

import { EpochsClient } from "@/components/epochs/epochs-client";
import { Badge } from "@/components/ui";
import { useMergedCases } from "@/store/use-cases";

export default function EpochsPage() {
  const { cases } = useMergedCases();
  return (
    <div className="space-y-5">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Epoch #1 Rewards</h1>
          <Badge tone="violet">VISION / PREVIEW</Badge>
        </div>
        <p className="mt-2 max-w-3xl text-[12px] leading-relaxed text-slate-400">
          One epoch equals one calendar month. Honest reporters accumulate weighted points across the epoch;
          at close a single Merkle root is published and every hunter claims $WINK plus their bond refund in
          one transaction. This page is a clearly-labelled simulation.
        </p>
      </header>
      <EpochsClient cases={cases} />
    </div>
  );
}
