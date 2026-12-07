"use client";

import { CHECKS_BY_LAYER, LAYERS, MAX_SCORE } from "@/lib/constants";
import { Badge } from "@/components/ui";
import { Fragment } from "react";

export function ChecklistTable() {
  return (
    <div className="space-y-3">
      <p className="text-[11px] text-slate-400">
        Four layers, exactly <span className="tabular text-white">{MAX_SCORE}</span> points. The score is the
        sum of passed checks; there are no partial credits and no hidden weights.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left">
          <thead>
            <tr className="text-[9px] uppercase tracking-[0.14em] text-slate-600">
              <th className="pb-2 font-medium">ID</th>
              <th className="pb-2 font-medium">Check</th>
              <th className="pb-2 font-medium">Pts</th>
              <th className="pb-2 font-medium">Passes when</th>
            </tr>
          </thead>
          <tbody>
            {LAYERS.map((layer) => (
              <Fragment key={layer.id}>
                <tr>
                  <td colSpan={4} className="pt-3 pb-1">
                    <div key={`${layer.id}-head`} className="flex items-center gap-2">
                      <Badge tone="cyan">Layer {layer.id}</Badge>
                      <span className="text-[11px] font-semibold text-slate-200">{layer.title}</span>
                      <span className="tabular text-[10px] text-slate-500">{layer.maxPoints} pts</span>
                    </div>
                  </td>
                </tr>
                {CHECKS_BY_LAYER[layer.id].map((c) => (
                  <tr key={c.id} className="border-t border-white/6">
                    <td className="tabular py-2 pr-3 align-top text-[10px] text-slate-500">{c.id}</td>
                    <td className="tabular py-2 pr-3 align-top text-[10.5px] font-semibold text-slate-200">{c.label}</td>
                    <td className="tabular py-2 pr-3 align-top text-[10.5px] text-[#22D3EE]">{c.points}</td>
                    <td className="py-2 align-top text-[10.5px] leading-relaxed text-slate-400">{c.help}</td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
