#!/usr/bin/env tsx
/**
 * Validates registry.json — the Dialect-compatible snapshot consumed by the
 * Sovereign Blinks runner and the bundled extension.
 */
import { readFileSync, existsSync } from "node:fs";
import { z } from "zod";
import { isValidHostname, isPrivateHost } from "../src/lib/validation";

const hostSchema = z.object({
  host: z.string().min(3).max(253),
  name: z.string().min(1).max(120),
  status: z.enum(["trusted", "watchlist", "malicious"]),
  category: z.string().min(1).max(80),
  scope: z.array(z.enum(["actions", "websites", "interstitials"])).min(1),
  notes: z.string().max(500),
  caseId: z.string().regex(/^WINK-\d{4}-\d{2}-[0-9A-Z]{4}$/).optional(),
});

const snapshotSchema = z.object({
  version: z.string().regex(/^v\d+\.\d+\.\d+$/),
  updatedAt: z.string(),
  trusted: z.array(hostSchema),
  watchlist: z.array(hostSchema),
  malicious: z.array(hostSchema),
});

const file = process.argv[2] ?? "registry.json";

if (!existsSync(file)) {
  console.error(`✖ ${file} not found`);
  process.exit(1);
}

const parsed = snapshotSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
if (!parsed.success) {
  for (const issue of parsed.error.issues) {
    console.error(`✖ ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

const snapshot = parsed.data;
const issues: string[] = [];
const seen = new Map<string, string>();

for (const bucket of ["trusted", "watchlist", "malicious"] as const) {
  for (const entry of snapshot[bucket]) {
    const bare = entry.host.replace(/:\d+$/, "").toLowerCase();
    if (entry.host !== bare && !/:\d+$/.test(entry.host)) {
      issues.push(`${bucket}/${entry.host}: host is not canonical lowercase`);
    }
    if (!isValidHostname(bare)) {
      issues.push(`${bucket}/${entry.host}: not a valid hostname`);
    }
    if (isPrivateHost(bare)) {
      issues.push(`${bucket}/${entry.host}: private / reserved address range is not allowed`);
    }
    const existing = seen.get(bare);
    if (existing) {
      issues.push(`${bucket}/${entry.host}: duplicated in ${existing}`);
    } else {
      seen.set(bare, bucket);
    }
    if (entry.status !== bucket) {
      issues.push(`${bucket}/${entry.host}: status "${entry.status}" does not match its bucket`);
    }
  }
}

if (issues.length) {
  for (const i of issues) console.error(`✖ ${i}`);
  process.exit(1);
}

console.log(
  `✔ ${file} — ${snapshot.trusted.length} trusted · ${snapshot.watchlist.length} watchlist · ${snapshot.malicious.length} malicious (${snapshot.version})`,
);
