import { BRAND_QUOTE, GITHUB_REPO, SOVEREIGN_SCAN } from "@/lib/constants";
import { Badge } from "@/components/ui";
import { ExternalLink, Github, ShieldCheck } from "lucide-react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="relative z-10 mt-16 border-t border-white/10 bg-[#04070E]/60">
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-[#00F0FF]" />
              <span className="text-sm font-bold tracking-tight text-white">
                WINK OPEN REGISTRY
              </span>
              <Badge tone="cyan">v1.0</Badge>
            </div>
            <p className="mt-3 max-w-md text-[11px] leading-relaxed text-slate-400">
              Community Security &amp; Blink Jail Portal by{" "}
              <a
                href={`https://github.com/${GITHUB_REPO.split("/")[0]}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-200 underline decoration-white/20 underline-offset-2 hover:text-white"
              >
                The Sovereign Protocol Group
              </a>
              . Zero-database GitOps: every verdict is a JSON file in a public repo.
            </p>
            <blockquote className="mt-4 border-l-2 border-[#8B5CF6]/40 pl-3 text-[11px] italic leading-relaxed text-slate-400">
              &ldquo;{BRAND_QUOTE}&rdquo;
            </blockquote>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Portal
            </p>
            <ul className="mt-3 space-y-1.5 text-[12px]">
              {[
                { href: "/", label: "Submit Red Flag" },
                { href: "/queue", label: "Live Case Queue" },
                { href: "/registry", label: "Blink Jail & Allowlist" },
                { href: "/epochs", label: "Epoch Rewards" },
                { href: "/docs", label: "Schema Docs" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="focus-ring rounded text-slate-400 transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Infrastructure
            </p>
            <ul className="mt-3 space-y-1.5 text-[12px]">
              <li>
                <a
                  href={SOVEREIGN_SCAN}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-400 transition hover:text-white"
                >
                  Sovereign Scan <ExternalLink size={11} />
                </a>
              </li>
              <li>
                <a
                  href={`https://github.com/${GITHUB_REPO}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-400 transition hover:text-white"
                >
                  <Github size={12} /> GitHub Repo
                </a>
              </li>
              <li>
                <Link href="/api/registry" className="focus-ring rounded tabular text-slate-400 hover:text-white">
                  /api/registry
                </Link>
              </li>
              <li>
                <Link href="/registry.json" className="focus-ring rounded tabular text-slate-400 hover:text-white">
                  registry.json
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/8 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] text-slate-500">
            © {new Date().getFullYear()} The Sovereign Protocol Group · MIT licensed registry data
          </p>
          <p className="text-[10px] text-slate-500">
            Explorer links route exclusively to <span className="text-slate-400">Sovereign Scan</span>.
            Never to third-party explorers.
          </p>
        </div>
      </div>
      <div className="h-14 xl:hidden" aria-hidden />
    </footer>
  );
}
