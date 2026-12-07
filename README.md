# Wink Open Registry — Community Security &amp; Blink Jail Portal (v1.0)

> *"A blink is closing and opening both eyes (an automatic reflex), while a wink is closing and opening just one eye (on purpose to send a signal)."*

A production-grade **Red Flag Case Submission & Community Security Portal** for Solana Actions / Blinks by **The Sovereign Protocol Group**.

Anyone can report a malicious Blink, stake an honest bond, and move the report through an **optimistic L2 challenge window** before it is batched into a single Solana L1 Merkle root. Every verdict is a JSON file in a public repository — zero database, fully forkable.

- Live portal: `https://wink-ten-sigma.vercel.app`
- Repo: `https://github.com/The-Sovereign-Protocol-Group/wink-open-registry`
- Explorer: **Sovereign Scan only** (`https://tspsp.vercel.app/scanner/…`) — never a third-party explorer.

---

## Honest build-stage transparency

The UI separates what is real today from what is simulated, so nobody is misled.

| LIVE — works today | VISION — simulated preview |
| --- | --- |
| Target URL validator + `dial.to/?action=` / `solana-action:` unwrapping | On-chain `Wink Escrow` SOL bond PDA |
| 14-Point checklist scorer (0–100) + verdict bands | Automated L2 optimistic rollup relay |
| Local read-only base64 TX decoder | Batched L1 Merkle root anchoring |
| Ed25519 off-chain `signMessage` proof (0 gas, 0 approvals) | `$WINK` monthly epoch claims |
| Canonical JSON + SHA-256 case hash | Token-2022 Soulbound badge NFTs |
| One-click evidence bundle download | Counter-bond arbitration by Gold Guardians |
| Pre-filled GitHub Issue / PR launcher | |
| SSRF-guarded advisory Action pre-scan (`/api/prescan`) | |

Every simulated surface carries a **`VISION / SIMULATED PREVIEW`** badge, and the bond step states explicitly: *"Escrow is a simulated preview — no mainnet bond is charged yet."*

---

## Pages

| Route | Purpose |
| --- | --- |
| `/` | 4-step Red Flag submission wizard |
| `/queue` | Live Case Queue — filter, search, countdowns, inspect drawer, dispute modal |
| `/registry` | Blink Jail &amp; Allowlist + Merkle proof verifier |
| `/epochs` | Epoch #1 monthly rewards (VISION / PREVIEW) |
| `/docs` | Schema docs, CI wiring, Merkle batch generation |
| `/api/registry` | Registry snapshot (`?format=dialect` for actions.json rules) |
| `/registry.json` | Static alias of the snapshot |
| `/api/cases` | GitOps case feed (`cases/pending/*.json` + `cases/finalized/*.json`) |
| `/api/prescan` | SSRF-hardened Action pre-scan (POST `{ url }`) |

### Submission wizard

1. **Target & classification** — Blink URL / apex host / program ID / drainer wallet, auto-normalised (wrappers unwrapped, host lower-cased, credentials stripped, IDN handled), live duplicate + homograph detection, cluster toggle, 6 threat categories, 4 severities.
2. **Forensics** — the **14-point Wink Inspector** across four collapsible layers, a plain-English summary, an optional **read-only** base64 TX inspector, an optional reference victim signature, and a PNG/WebP/JPG-only proof dropzone (≤5 MB, ≤3 files, EXIF warning, SHA-256 + pixel dimensions recorded).
3. **Bond & rollup window** — badge tier (Scout → Gold Guardian), SOL bond slider, exact payout table for all three verdicts, mandatory anti-griefing acknowledgement, and an automatic 24/48/72h optimistic window with a pipeline indicator.
4. **Sign & submit** — deterministic `WINK-YYYY-MM-XXXX` case ID, SHA-256 of the canonical payload, off-chain `signMessage`, JSON preview, and three CTAs: **GitHub Issue/PR**, **Download evidence bundle**, **Preview L2 staging receipt** (writes to `localStorage` so it appears instantly in the queue with a live countdown).

### The 14-point inspector (exactly 100 points)

| Layer | Checks | Points |
| --- | --- | --- |
| **A — Transport & Spec** | `HTTPS_STRICT` 8 · `SSRF_SAFE_HOST` 7 · `CORS_PREFLIGHT` 5 · `ACTIONS_JSON_BIND` 5 | 25 |
| **B — Metadata & Anti-Spoofing** | `SCHEMA_VALID` 5 · `HOMOGRAPH_GUARD` 6 · `HREF_ORIGIN_MATCH` 4 | 15 |
| **C — TX Payload Forensics** | `TX_DECODE_CLEAN` 7 · `PROGRAM_ALLOWLIST` 10 · `AUTHORITY_TRAP_SCAN` 12 · `FEE_PAYER_ISOLATION` 6 | 35 |
| **D — Simulation & Reputation** | `RPC_SIM_STATE_DIFF` 12 · `CHAINED_NEXT_AUDIT` 5 · `REGISTRY_REPUTATION` 8 | 25 |

Verdict bands: **85–100 Safe** · **60–84 Caution** · **30–59 Watchlist** · **0–29 Jailed**.

### Bond economics

| Tier | Confirmed malicious | Watchlist / inconclusive | False / spam | `$WINK` weight |
| --- | --- | --- | --- | --- |
| 0 · Scout | 25% fee / 75% refund | 40% / 60% | 75% slash / 25% refund | 1.0× |
| 1 · Bronze Watcher | 20% / 80% | 40% / 60% | 75% / 25% | 1.25× |
| 2 · Silver Sentinel | 15% / 85% | 40% / 60% | 75% / 25% | 1.6× |
| 3 · Gold Guardian | 10% / 90% | 40% / 60% | 75% / 25% | 2.2× |

Optimistic windows: **24h** fast-track (critical drainer with TX proof) · **48h** standard (phishing / spoofed host) · **72h** extended (previously trusted / high-traffic domain).

---

## Stack

- **Next.js 15** (App Router, TypeScript `strict`, `noUncheckedIndexedAccess`)
- **Tailwind CSS 4** (institutional dark obsidian design system, glass cards, grid + noise texture)
- **`lucide-react`**, **`qrcode`** (Solana Pay tip QR), **`zod`** (validation), **`@solana/web3.js`**
- **`@solana/wallet-adapter-react`** — wallet-standard discovery picks up **Phantom, Solflare, Backpack** without extra adapter bundles

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck  # tsc --noEmit
npm run merkle -- --build cases/finalized/*.json --out batches/today.json
```

---

## Repository layout

```
registry.json                     # trusted / watchlist / malicious snapshot (Dialect-compatible)
cases/
  pending/                        # staged L2 cases, inside their challenge window
  finalized/                      # resolved verdicts
  disputes/                       # counter-evidence / appeals (never deletes a case)
batches/2025-11-24.json           # merkle root + per-case proof paths
schema/red-flag-case.schema.json  # JSON Schema mirror of src/lib/validation.ts (zod)
scripts/
  validate-cases.ts               # CI entrypoint: schema + score recompute + duplicates
  validate-registry.ts            # registry.json guardrails
  merkle.ts                       # promote / build / verify
.github/workflows/
  validate-case.yml               # per-PR validation
  merkle-batch.yml                # nightly promote + anchor
```

### Wiring `cases/pending/*.json` validation (GitHub Actions)

`.github/workflows/validate-case.yml` runs on every PR that touches a case file:

1. `npm run typecheck`
2. `npx tsx scripts/validate-cases.ts --dir cases/pending --check-duplicates`
3. `npx tsx scripts/validate-cases.ts --dir cases/finalized --check-duplicates`
4. `npx tsx scripts/validate-registry.ts`
5. `npx tsx scripts/merkle.ts --build cases/finalized/*.json` — proves the batch still reproduces

The validator is deliberately strict, so a hand-edited submission cannot sneak through:

- zod schema match (`schemaVersion: "1.0.0"`, exactly 14 checklist keys, no extras)
- **`riskScore` is recomputed** from the checklist — a mismatch fails the PR
- `failedChecks` must equal the derived failure set
- `deadline` must equal `startedAt + hours`
- bond ≥ `0.05 SOL`
- signed reports must carry both `signature` and `signedMessage`
- duplicate `caseId` and duplicate open host reports are rejected (corroboration is the correct path)
- host canonicalisation (lowercase, no path) for host-type targets

### Merkle root batch generation

```bash
# 1. Promote every window-expired case into cases/finalized/
npx tsx scripts/merkle.ts --promote --dir cases/pending --apply

# 2. Build a deterministic tree + proofs
npx tsx scripts/merkle.ts --build cases/finalized/*.json --out batches/2025-11-24.json

# 3. Verify any single case against the published root
npx tsx scripts/merkle.ts --verify --file batches/2025-11-24.json --leaf WINK-2025-11-7K2Q
```

Leaf pre-image: `"<host>:<status>:<caseId>"` → `sha256("wink-leaf:" + leaf)`.
Leaves are **sorted** before construction and odd nodes are **promoted, not duplicated**, so the root is reproducible by anyone with the repo and free of CVE-2012-2459-style ambiguity. `merkle-batch.yml` runs this nightly and commits `batches/<date>.json`.

The same algorithm is exposed in the browser (`/registry` → *Open verifier*) so a user can run `verify(host, proof, merkleRoot)` without trusting a server.

---

## Where the data comes from

This repository is **private**, so `raw.githubusercontent.com` 404s without a token — an HTTP
read of `registry.json` would silently fall back to fixtures. The registry is therefore read
**straight off the checked-out files** (`readFileSync`), which is the honest GitOps model: the
JSON in the branch *is* the database.

| Env var | Effect |
| --- | --- |
| *(unset)* | Read `registry.json` + `cases/` from the repo checkout. Source header: `github`. |
| `WINK_FORCE_DEMO=1` | Always serve the bundled DEMO / PREVIEW snapshot. |
| `WINK_REGISTRY_REMOTE=1` | Opt into HTTP reads of a mirror (needs `WINK_GITHUB_TOKEN` if private). |
| `WINK_GITHUB_TOKEN` | Optional token used only for remote reads. |

`next.config.ts` sets `outputFileTracingIncludes` for `/`, `/registry`, `/api/registry`,
`/registry.json` and `/api/cases` so those JSON files are packaged into the Vercel functions —
without it, serverless deployments would fall back to the demo snapshot.

## Security posture

- **Strict Zod validation** on every input; Base58 pubkeys are validated with `@solana/web3.js` `PublicKey`, not a loose regex.
- **SSRF guard** on `/api/prescan`: loopback, RFC1918, link-local, CGNAT, IPv6 ULA and IPv4-mapped addresses are blocked **on every redirect hop**; redirects are capped at 3, the request times out at 5s (AbortController), the body is capped at 256 KB, and only JSON is parsed.
- **XSS safety**: SVG and HTML uploads are rejected by MIME allowlist (`image/png`, `image/webp`, `image/jpeg`); every user string is rendered as text — never `innerHTML`, never `dangerouslySetInnerHTML`.
- **Read-only TX decoder**: `src/lib/decode.ts` parses signature count, header, account keys, instructions and v0 lookup tables in-memory. It never signs, never broadcasts and never uploads the bytes. Dangerous primitives flagged: `SetAuthority` (6), `Approve` (4), `CloseAccount` (9), System `Assign` (1).
- **Off-chain auth only**: `signMessage` proves key control over `wink-report:<caseId>:sha256:<hash>` — zero gas, zero asset approvals. Unsigned drafts are fully supported (GitHub commit authorship becomes the auth).
- **Upload limits**: 5 MB per file, max 3 files, dimensions + SHA-256 committed — the raw image never enters the registry JSON.
- **Explorer hygiene**: every tx / account / token link is generated by `src/lib/scan.ts` and points at Sovereign Scan.
- **Headers**: `nosniff`, strict referrer policy, locked-down permissions policy. No `X-Frame-Options` (the portal is intentionally embeddable in the Sovereign Blinks runner).
- **Accessibility**: semantic landmarks, `aria-pressed` / `aria-expanded` / `aria-current`, focus-visible rings, focus trap + `Escape` close + arrow-key navigation on the tour, `prefers-reduced-motion` honoured, 375 px → 1440 px responsive with a bottom tab bar on mobile.

---

## Terminology & link rules enforced in code

- No fundraising-style jargon appears in any copy, identifier or filename.
- **Every** transaction, account and token link is generated by `src/lib/scan.ts`
  (`scanTx` / `scanAccount` / `scanToken`) and points at
  `https://tspsp.vercel.app/scanner/…`. Third-party explorer links are never constructed,
  and no component builds an explorer URL by hand.

Audit it in one command:

```bash
grep -rn "https://" src/lib/scan.ts        # the only explorer origin in the codebase
grep -rn "Scanner\|scanner/" src --include=*.tsx | head
```

---

## Supporting the registry

Tips fund registry operations, guardian arbitration and public proof hosting:

`EbNpPE574TXYdwEXiCayrhWekNntx6dCTsNSWHgPDyaA` (Solana mainnet)

The **Buy Me a Coffee (Solana)** button in the nav opens a Solana Pay QR, preset pills (0.05 / 0.1 / 0.25 / 1 SOL), a custom amount, an optional note, copy, wallet deep-link and a Sovereign Scan link.

---

MIT licensed registry data · built by **The Sovereign Protocol Group**
