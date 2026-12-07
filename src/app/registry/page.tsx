import { RegistryClient } from "@/components/registry/registry-client";
import { Badge } from "@/components/ui";
import { getRegistry } from "@/lib/registry-server";

export const metadata = {
  title: "Blink Jail & Allowlist",
  description:
    "Dialect-compatible allowlist, watchlist and Blink Jail for Solana Actions — consumed by the Sovereign Blinks runner and bundled extension.",
};

export default async function RegistryPage() {
  const snapshot = await getRegistry();

  return (
    <div className="space-y-5">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Blink Jail &amp; Allowlist
          </h1>
          <Badge tone="cyan">Dialect-compatible</Badge>
          <Badge tone={snapshot.live ? "emerald" : "amber"}>
            {snapshot.live ? "live snapshot" : "DEMO / PREVIEW"}
          </Badge>
        </div>
        <p className="mt-2 max-w-3xl text-[12px] leading-relaxed text-slate-400">
          The community registry consumed by the Sovereign Blinks web runner and the bundled Chrome
          extension. Zero centralized gatekeeping — fork the repo, add hosts in{" "}
          <span className="tabular text-slate-300">registry.json</span>, or extend{" "}
          <span className="tabular text-slate-300">EXTRA_TRUSTED_HOSTS</span>.
        </p>
        {snapshot.error ? (
          <p className="mt-2 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/[0.07] px-3 py-2 text-[10.5px] text-[#F59E0B]">
            {snapshot.error}
          </p>
        ) : null}
      </header>

      <RegistryClient snapshot={snapshot.data} live={snapshot.live} />
    </div>
  );
}
