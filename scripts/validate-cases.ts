#!/usr/bin/env tsx
/**
 * CI entrypoint: validate every case file against the registry rules.
 *
 *   npx tsx scripts/validate-cases.ts --dir cases/pending
 *   npx tsx scripts/validate-cases.ts --dir cases --check-duplicates
 */
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { registryCaseSchema } from "../src/lib/validation";
import { CHECKS } from "../src/lib/constants";
import { scoreChecklist } from "../src/lib/score";

type Issue = { file: string; level: "error" | "warn"; message: string };

function collect(paths: string[]): string[] {
  const files: string[] = [];
  for (const p of paths) {
    if (!existsSync(p)) continue;
    if (statSync(p).isDirectory()) {
      for (const f of readdirSync(p)) if (f.endsWith(".json")) files.push(join(p, f));
    } else if (p.endsWith(".json")) {
      files.push(p);
    }
  }
  return files;
}

function main() {
  const argv = process.argv.slice(2);
  const dirs: string[] = [];
  let checkDuplicates = false;

  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--dir") {
      const d = argv[i + 1];
      if (d) dirs.push(d);
      i += 1;
    } else if (argv[i] === "--check-duplicates") {
      checkDuplicates = true;
    } else if (argv[i] && !argv[i]!.startsWith("--")) {
      dirs.push(argv[i]!);
    }
  }

  const files = collect(dirs.length ? dirs : ["cases/pending"]);
  const issues: Issue[] = [];
  const seenHosts = new Map<string, string>();
  const seenIds = new Map<string, string>();
  const expectedPoints = CHECKS.reduce((s, c) => s + c.points, 0);

  if (expectedPoints !== 100) {
    issues.push({ file: "-", level: "error", message: `Checklist weights total ${expectedPoints}, expected 100.` });
  }

  if (files.length === 0) {
    console.log("ℹ No case files found — nothing to validate.");
    return;
  }

  for (const file of files) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(file, "utf8"));
    } catch (err) {
      issues.push({ file, level: "error", message: `Invalid JSON: ${(err as Error).message}` });
      continue;
    }

    const parsed = registryCaseSchema.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        issues.push({
          file,
          level: "error",
          message: `${issue.path.join(".") || "<root>"}: ${issue.message}`,
        });
      }
      continue;
    }

    const c = parsed.data;

    // Recompute the score — a mismatch means the submitter hand-edited it.
    const recomputed = scoreChecklist(c.evidence.checklist as never);
    if (recomputed.score !== c.evidence.riskScore) {
      issues.push({
        file,
        level: "error",
        message: `riskScore ${c.evidence.riskScore} ≠ recomputed ${recomputed.score}.`,
      });
    }
    const failed = [...recomputed.failedChecks].sort().join(",");
    const declared = [...c.evidence.failedChecks].sort().join(",");
    if (failed !== declared) {
      issues.push({
        file,
        level: "error",
        message: `failedChecks does not match the checklist (expected [${failed}]).`,
      });
    }

    // Window sanity: deadline must equal startedAt + hours.
    const started = new Date(c.optimisticWindow.startedAt).getTime();
    const deadline = new Date(c.optimisticWindow.deadline).getTime();
    const expected = started + c.optimisticWindow.hours * 3_600_000;
    if (Math.abs(deadline - expected) > 1000) {
      issues.push({
        file,
        level: "error",
        message: `deadline is not startedAt + ${c.optimisticWindow.hours}h.`,
      });
    }
    if (started > Date.now() + 60_000) {
      issues.push({ file, level: "warn", message: "startedAt is in the future." });
    }

    // Bond floor
    if (c.reporter.bondSol < 0.05) {
      issues.push({ file, level: "error", message: "bondSol below the 0.05 SOL floor." });
    }

    // Host canonicalisation (program IDs / wallets are Base58, not hostnames)
    const isHostTarget = c.target.type === "blink_url" || c.target.type === "apex_host";
    if (isHostTarget && (c.target.host !== c.target.host.toLowerCase() || c.target.host.includes("/"))) {
      issues.push({ file, level: "error", message: "target.host is not a canonical lowercase host." });
    }

    // Signed reports must carry both a signature and the signed message.
    if (c.reporter.signed && (!c.reporter.signature || !c.reporter.signedMessage)) {
      issues.push({ file, level: "error", message: "reporter.signed=true requires a signature and signedMessage." });
    }

    if (checkDuplicates) {
      if (seenIds.has(c.caseId)) {
        issues.push({ file, level: "error", message: `Duplicate caseId (also in ${seenIds.get(c.caseId)}).` });
      }
      seenIds.set(c.caseId, file);

      const hostKey = c.target.host;
      const prev = seenHosts.get(hostKey);
      if (prev) {
        const isOpen = c.status === "staged_l2" || c.status === "challenged";
        issues.push({
          file,
          level: isOpen ? "error" : "warn",
          message: `Host ${hostKey} already has a case (${prev}). Use corroboration instead of a duplicate.`,
        });
      } else {
        seenHosts.set(hostKey, file);
      }
    }

    console.log(`${issues.some((i) => i.file === file && i.level === "error") ? "✖" : "✔"} ${file}`);
  }

  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warn");

  if (issues.length) {
    console.log("");
    for (const i of issues) {
      console.log(`${i.level === "error" ? "✖ ERROR" : "⚠ WARN "} ${i.file}\n        ${i.message}`);
    }
  }

  console.log(`\n${files.length} file(s) · ${errors.length} error(s) · ${warnings.length} warning(s)`);
  if (errors.length) process.exitCode = 1;
}

main();
