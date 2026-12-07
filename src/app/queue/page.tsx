import { QueueClient } from "@/components/queue/queue-client";
import { Badge, Dot } from "@/components/ui";

export const metadata = {
  title: "Live Case Queue",
  description:
    "Every Red Flag case moving through the optimistic L2 challenge window: countdown timers, risk scores, bonds and counter-evidence appeals.",
};

export default function QueuePage() {
  return (
    <div className="space-y-5">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Live Case Queue</h1>
          <Badge tone="cyan">L2 staging zone</Badge>
          <Badge tone="slate">
            <Dot tone="amber" /> optimistic · assume innocent until proven
          </Badge>
        </div>
        <p className="mt-2 max-w-3xl text-[12px] leading-relaxed text-slate-400">
          Reports land here the moment they are staged. The countdown is the challenge window: if no
          counter-evidence or winning appeal lands before it expires, the verdict is batched into the next
          Solana L1 Merkle root. Cases you stage locally appear instantly with a live timer.
        </p>
      </header>

      <QueueClient />
    </div>
  );
}
