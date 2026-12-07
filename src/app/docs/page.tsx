import { ChecklistTable } from "@/components/docs/checklist-table";
import { CodeBlock } from "@/components/docs/code-block";
import { Badge, LiveBadge, SectionLabel } from "@/components/ui";
import { GITHUB_REPO, TIERS } from "@/lib/constants";

export const metadata = {
  title: "Schema Docs",
  description:
    "Case schema v1.0.0, GitHub Actions validation, Merkle batch generation and the 14-point inspector reference.",
};

const EXAMPLE_CASE = `{
  "caseId": "WINK-2025-11-7K2Q",
  "submittedAt": "2025-11-24T09:12:00.000Z",
  "cluster": "mainnet-beta",
  "target": {
    "type": "blink_url",
    "raw": "https://example-drainer.com/api/actions/claim",
    "host": "example-drainer.com",
    "url": "https://example-drainer.com/api/actions/claim"
  },
  "classification": {
    "category": "wallet_drainer",
    "severity": "critical"
  },
  "evidence": {
    "checklist": {
      "HTTPS_STRICT": true,
      "SSRF_SAFE_HOST": true,
      "CORS_PREFLIGHT": true,
      "ACTIONS_JSON_BIND": true,
      "SCHEMA_VALID": true,
      "HOMOGRAPH_GUARD": false,
      "HREF_ORIGIN_MATCH": true,
      "TX_DECODE_CLEAN": true,
      "PROGRAM_ALLOWLIST": false,
      "AUTHORITY_TRAP_SCAN": false,
      "FEE_PAYER_ISOLATION": true,
      "RPC_SIM_STATE_DIFF": false,
      "CHAINED_NEXT_AUDIT": true,
      "REGISTRY_REPUTATION": false
    },
    "riskScore": 45,
    "failedChecks": [
      "HOMOGRAPH_GUARD",
      "PROGRAM_ALLOWLIST",
      "AUTHORITY_TRAP_SCAN",
      "RPC_SIM_STATE_DIFF",
      "REGISTRY_REPUTATION"
    ],
    "summary": "Claim flow asks the signer to approve a delegate for the full SPL balance.",
    "victimTxSignature": "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW",
    "decodedTx": null,
    "proofs": [
      {
        "name": "payload.png",
        "mime": "image/png",
        "sizeBytes": 184320,
        "width": 1200,
        "height": 630,
        "sha256": "9f2c1d7e5b8a64031234567890abcdef0123456789abcdef0123456789abcdef"
      }
    ]
  },
  "reporter": {
    "wallet": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    "tier": 2,
    "bondSol": 0.25,
    "signed": true,
    "signature": "<base58 ed25519 signature>",
    "signedMessage": "wink-report:WINK-2025-11-7K2Q:sha256:<hash>"
  },
  "optimisticWindow": {
    "hours": 24,
    "reason": "24h fast-track — critical drainer with a reference victim transaction signature.",
    "startedAt": "2025-11-24T09:12:00.000Z",
    "deadline": "2025-11-25T09:12:00.000Z"
  },
  "status": "staged_l2",
  "resolution": null,
  "source": "github"
}`;

const WORKFLOW = `name: validate-red-flag-case

on:
  pull_request:
    paths:
      - "cases/pending/*.json"
      - "cases/finalized/*.json"

permissions:
  contents: read
  pull-requests: write

jobs:
  schema:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - name: Validate every changed case file
        run: |
          npx tsx scripts/validate-cases.ts \\
            --schema schema/red-flag-case.schema.json \\
            --dir cases/pending
      - name: Reject duplicate caseId / host collisions
        run: npx tsx scripts/validate-cases.ts --check-duplicates --dir cases`;

const MERKLE = `name: batch-merkle-root

on:
  schedule:
    - cron: "0 2 * * *"        # daily, 02:00 UTC
  workflow_dispatch:

permissions:
  contents: write

jobs:
  batch:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      # 1. Promote every window-expired staged case
      - run: npx tsx scripts/merkle.ts --promote --dir cases/pending
      # 2. Build a deterministic tree over the batch
      - name: Build Merkle root
        run: |
          npx tsx scripts/merkle.ts \\
            --build cases/finalized/*.json \\
            --out batches/$(date -u +%Y-%m-%d).json \\
            --verbose
      # 3. Commit the batch manifest (root + proofs)
      - name: Commit
        run: |
          git config user.name  "wink-registry-bot"
          git config user.email "bot@sovereign-protocol.group"
          git add batches/
          git commit -m "chore(batch): anchor $(date -u +%Y-%m-%d) merkle root" || true
          git push`;

const MERKLE_LIB = `import { buildMerkleTree, buildMerkleProof, verifyMerkleProof } from "@/lib/merkle";

// Leaf pre-image = "<host>:<status>:<caseId>"
const leaves = cases.map((c) => \`\${c.target.host}:\${c.status}:\${c.caseId}\`);

const tree = await buildMerkleTree(leaves);          // sorted → deterministic
const proof = await buildMerkleProof(tree, leaves[0]);

console.log("root", tree.root);                       // 32-byte hex, anchor this
console.log("ok", await verifyMerkleProof(proof, tree.root));  // true`;

export default function DocsPage() {
  return (
    <div className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Schema Docs</h1>
          <LiveBadge />
          <Badge tone="slate">schemaVersion 1.0.0</Badge>
        </div>
        <p className="mt-2 max-w-3xl text-[12px] leading-relaxed text-slate-400">
          The registry is a Git repository. A case is a single JSON file under{" "}
          <span className="tabular text-slate-300">cases/pending/</span> and only moves to{" "}
          <span className="tabular text-slate-300">cases/finalized/</span> once the optimistic window closes
          without a winning appeal. CI validates every PR; a scheduled job batches verdicts into one Merkle
          root per day.
        </p>
      </header>

      {/* Paths */}
      <section className="card-glass p-4">
        <SectionLabel>Repository layout</SectionLabel>
        <CodeBlock
          title="tree"
          language="tree"
          className="mt-2"
          code={`${GITHUB_REPO}/
├── registry.json                 # trusted / watchlist / malicious snapshot
├── cases/
│   ├── pending/                  # staged L2 cases (in their challenge window)
│   ├── finalized/                # resolved verdicts (jailed / watchlist / rejected)
│   └── disputes/                 # counter-evidence + appeals (never deletes a case)
├── batches/
│   └── 2025-11-24.json           # merkle root + per-case proof paths
├── schema/
│   └── red-flag-case.schema.json # JSON Schema (zod mirror in src/lib/validation.ts)
└── scripts/
    ├── validate-cases.ts         # CI entrypoint
    └── merkle.ts                 # promote / build / verify`}
        />
      </section>

      {/* Case schema */}
      <section className="card-glass p-4">
        <div className="flex flex-wrap items-center gap-2">
          <SectionLabel>Case schema · v1.0.0</SectionLabel>
          <Badge tone="cyan">required</Badge>
          <span className="ml-auto tabular text-[10px] text-slate-500">
            cases/pending/&lt;caseId&gt;.json
          </span>
        </div>
        <CodeBlock code={EXAMPLE_CASE} title="example case" maxHeight="26rem" className="mt-2" />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead>
              <tr className="text-[9px] uppercase tracking-[0.14em] text-slate-600">
                <th className="pb-2 font-medium">Field</th>
                <th className="pb-2 font-medium">Type</th>
                <th className="pb-2 font-medium">Rule</th>
              </tr>
            </thead>
            <tbody className="text-[10.5px]">
              {[
                ["caseId", "string", "WINK-YYYY-MM-XXXX · deterministic, collision-checked in CI"],
                ["submittedAt", "ISO-8601", "Must be within 7 days of the PR creation date"],
                ["cluster", "enum", "mainnet-beta | devnet"],
                ["target.host", "string", "canonical host, lowercase, no path/query/credentials"],
                ["target.url", "string|null", "http(s) URL only when type = blink_url"],
                ["classification.category", "enum", "6 threat categories"],
                ["classification.severity", "enum", "critical | high | medium | low"],
                ["evidence.checklist", "object", "exactly 14 boolean keys — no extras"],
                ["evidence.riskScore", "int 0–100", "recomputed in CI; mismatch fails the PR"],
                ["evidence.summary", "string", "30–1000 chars, escaped on render"],
                ["evidence.proofs[]", "array ≤3", "png/webp/jpeg ≤5 MB; hash + dimensions only"],
                ["reporter.bondSol", "number", "≥ 0.05"],
                ["reporter.tier", "0|1|2|3", "maps to the fee/refund table"],
                ["optimisticWindow.hours", "24|48|72", "derived — CI verifies the assignment logic"],
                ["status", "enum", "staged_l2 | challenged | confirmed_malicious | watchlist | rejected_false"],
              ].map(([f, t, r]) => (
                <tr key={f} className="border-t border-white/6">
                  <td className="tabular py-1.5 pr-3 align-top text-slate-200">{f}</td>
                  <td className="tabular py-1.5 pr-3 align-top text-[#22D3EE]">{t}</td>
                  <td className="py-1.5 align-top leading-relaxed text-slate-400">{r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Checklist */}
      <section className="card-glass p-4">
        <SectionLabel>14-Point inspector reference</SectionLabel>
        <div className="mt-2">
          <ChecklistTable />
        </div>
      </section>

      {/* Economics */}
      <section className="card-glass p-4">
        <SectionLabel>Bond economics</SectionLabel>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[440px] text-left">
            <thead>
              <tr className="text-[9px] uppercase tracking-[0.14em] text-slate-600">
                <th className="pb-2 font-medium">Tier</th>
                <th className="pb-2 font-medium">Confirmed</th>
                <th className="pb-2 font-medium">Inconclusive</th>
                <th className="pb-2 font-medium">False / spam</th>
                <th className="pb-2 font-medium">$WINK</th>
              </tr>
            </thead>
            <tbody className="text-[10.5px]">
              {TIERS.map((t) => (
                <tr key={t.tier} className="border-t border-white/6">
                  <td className="py-1.5 pr-3 text-slate-200">
                    {t.badge}
                  </td>
                  <td className="tabular py-1.5 pr-3 text-[#14F195]">
                    {t.refundPct}% refund / {t.feePct}% fee
                  </td>
                  <td className="tabular py-1.5 pr-3 text-[#F59E0B]">60% / 40%</td>
                  <td className="tabular py-1.5 pr-3 text-[#FB7185]">25% / 75%</td>
                  <td className="tabular py-1.5 text-slate-300">{t.winkMultiplier}×</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
          All bond mechanics are recorded in JSON today and enforced socially by guardians. The escrow PDA
          that would hold SOL on-chain is a vision feature and is labelled as such throughout the portal.
        </p>
      </section>

      {/* Merkle */}
      <section className="card-glass p-4">
        <div className="flex flex-wrap items-center gap-2">
          <SectionLabel>Merkle batch generation</SectionLabel>
          <Badge tone="violet">anchor 32 bytes per batch</Badge>
        </div>
        <CodeBlock code={MERKLE_LIB} title="lib/merkle.ts usage" className="mt-2" />
        <p className="mt-2 text-[10.5px] leading-relaxed text-slate-500">
          Leaves are <span className="tabular text-slate-300">sha256(&quot;wink-leaf:&lt;host&gt;:&lt;status&gt;:&lt;caseId&gt;&quot;)</span>{" "}
          and are sorted before construction, so the root is reproducible by anyone with the repo. Odd node
          counts are promoted rather than duplicated — no CVE-2012-2459 style ambiguity.
        </p>
      </section>

      {/* CI workflows */}
      <section className="card-glass p-4">
        <SectionLabel>GitHub Actions</SectionLabel>
        <div className="mt-2 grid gap-3 lg:grid-cols-2">
          <CodeBlock code={WORKFLOW} title=".github/workflows/validate-case.yml" maxHeight="22rem" />
          <CodeBlock code={MERKLE} title=".github/workflows/merkle-batch.yml" maxHeight="22rem" />
        </div>
      </section>

      {/* Security */}
      <section className="card-glass p-4">
        <SectionLabel>Security posture</SectionLabel>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {[
            ["Strict Zod validation", "Every input is validated client-side with zod before a payload is built. Base58 pubkeys go through @solana/web3.js PublicKey."],
            ["SSRF guard", "Any server-side pre-scan blocks loopback, RFC1918, link-local, CGNAT and IPv6 ULA ranges, caps redirects at 3 and times out at 5s."],
            ["XSS safety", "Uploaded SVGs and HTML are rejected outright; every user string is rendered as text, never innerHTML."],
            ["Read-only TX decoder", "Serialized transactions are parsed in-memory. Nothing is signed, broadcast or uploaded."],
            ["Upload limits", "PNG/WebP/JPEG only, 5 MB per file, maximum 3 files, dimension + SHA-256 recorded."],
            ["Explorer hygiene", "All tx/account/token links route to Sovereign Scan. Third-party explorers are never linked."],
          ].map(([t, d]) => (
            <li key={t} className="rounded-lg border border-white/8 bg-white/[0.02] p-2.5">
              <p className="text-[11px] font-semibold text-white">{t}</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card-glass p-4">
        <SectionLabel>Wire it up in four steps</SectionLabel>
        <ol className="mt-2 space-y-2">
          {[
            "Copy .github/workflows/validate-case.yml and add schema/red-flag-case.schema.json to the repo.",
            "Enable branch protection on main requiring the validate-red-flag-case check.",
            "Add merkle-batch.yml so window-expired cases are promoted and batched nightly.",
            "Point the registry consumer at /api/registry?format=dialect or commit registry.json directly.",
          ].map((s, i) => (
            <li key={s} className="flex gap-2.5">
              <span className="tabular grid size-5 shrink-0 place-items-center rounded-full border border-[#00F0FF]/35 bg-[#00F0FF]/10 text-[9px] font-bold text-[#22D3EE]">
                {i + 1}
              </span>
              <p className="text-[11px] leading-relaxed text-slate-300">{s}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
