import { CHECKS, MAX_SCORE, verdictForScore } from "./constants";
import type { CheckId, Severity, ThreatCategory, VerdictBand } from "./types";

export type ScoreResult = {
  score: number;
  maxScore: number;
  failedChecks: CheckId[];
  passedChecks: CheckId[];
  band: VerdictBand;
  layerScores: Record<"A" | "B" | "C" | "D", { earned: number; max: number }>;
};

export function scoreChecklist(checklist: Record<CheckId, boolean>): ScoreResult {
  let score = 0;
  const failedChecks: CheckId[] = [];
  const passedChecks: CheckId[] = [];
  const layerScores = {
    A: { earned: 0, max: 0 },
    B: { earned: 0, max: 0 },
    C: { earned: 0, max: 0 },
    D: { earned: 0, max: 0 },
  };

  for (const check of CHECKS) {
    layerScores[check.layer].max += check.points;
    if (checklist[check.id]) {
      score += check.points;
      passedChecks.push(check.id);
    } else {
      failedChecks.push(check.id);
      layerScores[check.layer].earned += 0;
    }
  }

  // earned per layer = max - failed points in layer
  for (const layer of ["A", "B", "C", "D"] as const) {
    const failedPoints = CHECKS.filter(
      (c) => c.layer === layer && !checklist[c.id],
    ).reduce((s, c) => s + c.points, 0);
    layerScores[layer].earned = layerScores[layer].max - failedPoints;
  }

  const clamped = Math.max(0, Math.min(MAX_SCORE, score));
  return {
    score: clamped,
    maxScore: MAX_SCORE,
    failedChecks,
    passedChecks,
    band: verdictForScore(clamped),
    layerScores,
  };
}

export function emptyChecklist(): Record<CheckId, boolean> {
  return CHECKS.reduce(
    (acc, c) => ({ ...acc, [c.id]: false }),
    {} as Record<CheckId, boolean>,
  );
}

export function passAllChecklist(): Record<CheckId, boolean> {
  return CHECKS.reduce(
    (acc, c) => ({ ...acc, [c.id]: true }),
    {} as Record<CheckId, boolean>,
  );
}

/**
 * Optimistic challenge window assignment.
 * 24h = critical drainer with TX proof · 48h = phishing / spoofed host
 * 72h = previously trusted / high-traffic domain.
 */
export function assignWindow(args: {
  category: ThreatCategory;
  severity: Severity;
  hasTxProof: boolean;
  previouslyTrusted: boolean;
}): { hours: 24 | 48 | 72; reason: string } {
  if (args.previouslyTrusted) {
    return {
      hours: 72,
      reason: "72h extended — target was previously allowlisted or is a high-traffic domain (owner appeal rights).",
    };
  }
  if (
    args.category === "wallet_drainer" &&
    args.severity === "critical" &&
    args.hasTxProof
  ) {
    return {
      hours: 24,
      reason: "24h fast-track — critical drainer with a reference victim transaction signature.",
    };
  }
  if (
    args.category === "typosquat_homograph" ||
    args.category === "fake_airdrop_phishing" ||
    args.category === "bait_switch_redirect"
  ) {
    return {
      hours: 48,
      reason: "48h standard — phishing / spoofed host requires owner response time.",
    };
  }
  if (args.severity === "critical") {
    return {
      hours: 24,
      reason: "24h fast-track — critical severity reported by a verified inspector.",
    };
  }
  return {
    hours: 48,
    reason: "48h standard — default optimistic window for unproven classification.",
  };
}

/**
 * Severity weighting used by the Epoch reward preview.
 * Critical 3.0× · High 2.2× · Medium 1.5× · Low 1.0×
 */
export const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 3,
  high: 2.2,
  medium: 1.5,
  low: 1,
};
