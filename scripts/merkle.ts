#!/usr/bin/env tsx
/**
 * Merkle batch pipeline for the Wink Open Registry.
 *
 *   npx tsx scripts/merkle.ts --promote --dir cases/pending
 *   npx tsx scripts/merkle.ts --build cases/finalized/*.json --out batches/2025-11-24.json
 *   npx tsx scripts/merkle.ts --verify batches/2025-11-24.json --leaf <caseId>
 *
 * Leaf pre-image: "<host>:<status>:<caseId>"  (sorted before tree construction)
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";

type CaseFile = {
  caseId: string;
  status: string;
  target?: { host?: string };
  optimisticWindow?: { deadline?: string; hours?: number };
  resolution?: unknown;
  [k: string]: unknown;
};

const sha256 = (input: string) => createHash("sha256").update(input).digest("hex");

function parseArgs(argv: string[]) {
  const flags = new Set<string>();
  const values: Record<string, string[]> = {};
  const positional: string[] = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        values[key] = [...(values[key] ?? []), next];
        i += 1;
      } else {
        flags.add(key);
      }
    } else {
      positional.push(arg);
    }
  }
  return { flags, values, positional };
}

function readCases(paths: string[]): CaseFile[] {
  const out: CaseFile[] = [];
  for (const p of paths) {
    if (!existsSync(p)) continue;
    const files = p.endsWith(".json") ? [p] : readdirSync(p).filter((f) => f.endsWith(".json")).map((f) => join(p, f));
    for (const file of files) {
      try {
        out.push(JSON.parse(readFileSync(file, "utf8")) as CaseFile);
      } catch (err) {
        console.error(`✖ ${file}: ${(err as Error).message}`);
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------

function buildLeavesSync(cases: CaseFile[]) {
  return cases
    .map((c) => `${c.target?.host ?? "unknown"}:${c.status}:${c.caseId}`)
    .sort();
}

function buildTree(leafValues: string[]) {
  const leaves = leafValues.map((value) => ({ value, hash: sha256(`wink-leaf:${value}`) }));
  const layers: string[][] = [leaves.map((l) => l.hash)];
  let current = layers[0]!;

  while (current.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < current.length; i += 2) {
      const left = current[i]!;
      const right = current[i + 1];
      // Odd node is promoted, never duplicated (avoids CVE-2012-2459 ambiguity).
      next.push(right ? sha256(left + right) : left);
    }
    layers.push(next);
    current = next;
  }

  const proofs = leaves.map((leaf, index) => {
    const siblings: { hash: string; position: "left" | "right" }[] = [];
    let idx = index;
    for (let level = 0; level < layers.length - 1; level += 1) {
      const layer = layers[level]!;
      const isRight = idx % 2 === 1;
      const sib = layer[isRight ? idx - 1 : idx + 1];
      if (sib) siblings.push({ hash: sib, position: isRight ? "left" : "right" });
      idx = Math.floor(idx / 2);
    }
    return {
      leaf: leaf.hash,
      value: leaf.value,
      index,
      siblings,
      root: current[0] ?? "",
      valid: verify(leaf.hash, siblings, current[0] ?? ""),
    };
  });

  return { root: current[0] ?? "", layers, leaves, proofs };
}

function verify(leafHash: string, siblings: { hash: string; position: "left" | "right" }[], root: string) {
  let hash = leafHash;
  for (const s of siblings) {
    hash = s.position === "left" ? sha256(s.hash + hash) : sha256(hash + s.hash);
  }
  return hash === root;
}

// ---------------------------------------------------------------------------

function promote(dir: string, apply: boolean) {
  const cases = readCases([dir]);
  const now = Date.now();
  let promoted = 0;

  for (const c of cases) {
    const deadline = c.optimisticWindow?.deadline ? new Date(c.optimisticWindow.deadline).getTime() : 0;
    if (c.status !== "staged_l2" && c.status !== "challenged") continue;
    if (!deadline || deadline > now) continue;

    promoted += 1;
    console.log(`↗ promote ${c.caseId} (window closed ${new Date(deadline).toISOString()})`);
    if (!apply) continue;

    const next: CaseFile = {
      ...c,
      status: "confirmed_malicious",
      challenged: c.status === "challenged",
      resolution: {
        decidedAt: new Date().toISOString(),
        verdict: "confirmed_malicious",
        feePct: 20,
        refundPct: 80,
        slashPct: 0,
        bondPayoutSol: Number((((c as { reporter?: { bondSol?: number } }).reporter?.bondSol ?? 0.05) * 0.8).toFixed(6)),
        note: "Auto-promoted by scripts/merkle.ts — window expired with no winning appeal.",
      },
    };
    const target = join("cases/finalized", `${c.caseId}.json`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  }

  console.log(`\n${promoted} case(s) ${apply ? "promoted" : "eligible for promotion"} · pass --apply to write`);
}

function build(inputs: string[], out?: string) {
  const cases = readCases(inputs);
  if (cases.length === 0) {
    console.error("No cases found. Pass file globs or a directory.");
    process.exitCode = 1;
    return;
  }

  const leafValues = buildLeavesSync(cases);
  const tree = buildTree(leafValues);

  const manifest = {
    kind: "wink-registry-batch",
    schemaVersion: "1.0.0",
    generatedAt: new Date().toISOString(),
    leafPreimage: "<host>:<status>:<caseId>",
    count: cases.length,
    merkleRoot: tree.root,
    cases: cases.map((c) => ({
      caseId: c.caseId,
      host: c.target?.host ?? "unknown",
      status: c.status,
    })),
    proofs: tree.proofs.map((p) => ({
      caseId: cases.find((c) => leafValues[p.index]?.includes(c.caseId))?.caseId ?? null,
      value: p.value,
      leaf: p.leaf,
      index: p.index,
      siblings: p.siblings,
      valid: p.valid,
    })),
  };

  console.log(`\nmerkleRoot  ${tree.root}`);
  console.log(`leaves      ${tree.leaves.length}`);
  console.log(`depth       ${tree.layers.length - 1}`);
  console.log(`proofs ok   ${tree.proofs.filter((p) => p.valid).length}/${tree.proofs.length}`);

  if (out) {
    mkdirSync(dirname(resolve(out)), { recursive: true });
    writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    console.log(`written     ${out}`);
  }
}

function verifyManifest(file: string, leafQuery: string) {
  if (!existsSync(file)) {
    console.error(`✖ ${file} not found`);
    process.exitCode = 1;
    return;
  }
  const manifest = JSON.parse(readFileSync(file, "utf8")) as {
    merkleRoot: string;
    proofs: { value: string; leaf: string; siblings: { hash: string; position: "left" | "right" }[]; valid: boolean }[];
  };

  const matches = manifest.proofs.filter((p) => p.value.includes(leafQuery));
  if (matches.length === 0) {
    console.error(`✖ no proof matches "${leafQuery}"`);
    process.exitCode = 1;
    return;
  }

  for (const m of matches) {
    const ok = verify(m.leaf, m.siblings, manifest.merkleRoot);
    console.log(`${ok ? "✔" : "✖"} ${m.value}  root=${manifest.merkleRoot.slice(0, 16)}…`);
    if (!ok) process.exitCode = 1;
  }
}

// ---------------------------------------------------------------------------

const { flags, values, positional } = parseArgs(process.argv.slice(2));

const buildInputs = [...(values.build ?? []), ...(values.dir ?? []), ...positional];

if (flags.has("promote") || values.promote) {
  promote(values.dir?.[0] ?? "cases/pending", flags.has("apply"));
} else if (flags.has("build") || values.build) {
  build(buildInputs.length ? buildInputs : ["cases/finalized"], values.out?.[0]);
} else if (flags.has("verify")) {
  const file = values.file?.[0] ?? positional[0];
  if (!file) {
    console.error("Usage: merkle.ts --verify --file batches/<date>.json --leaf <caseId>");
    process.exitCode = 1;
  } else {
    verifyManifest(file, values.leaf?.[0] ?? "");
  }
} else {
  console.log(`Wink Open Registry — Merkle batch CLI

  --promote --dir cases/pending [--apply]   Promote window-expired cases
  --build cases/finalized/*.json --out f    Build a deterministic root + proofs
  --verify --file batches/x.json --leaf ID  Verify a proof against the root
`);
}
