import type { Finding, Severity } from '../types/finding';

export interface ScoreResult {
  score: number;
  confidence: number;
  manualChecksCount: number;
}

const SEVERITY_WEIGHTS: Record<Severity, number> = {
  high: 15,
  medium: 8,
  low: 3,
};

const CONFIDENCE_PENALTY_PER_MANUAL_CHECK = 15;

export function isNeedsManualCheck(finding: Finding): boolean {
  return (
    finding.id.startsWith('needs-manual-check') ||
    /needs[\s-]manual/i.test(finding.title)
  );
}

export function computeScore(findings: Finding[]): ScoreResult {
  let totalDeduction = 0;
  let manualChecksCount = 0;

  for (const finding of findings) {
    const baseWeight = SEVERITY_WEIGHTS[finding.severity];

    if (isNeedsManualCheck(finding)) {
      totalDeduction += baseWeight / 2;
      manualChecksCount += 1;
    } else {
      totalDeduction += baseWeight;
    }
  }

  const score = Math.max(0, Math.round(100 - totalDeduction));
  const confidence = Math.max(
    0,
    100 - manualChecksCount * CONFIDENCE_PENALTY_PER_MANUAL_CHECK
  );

  return {
    score,
    confidence,
    manualChecksCount,
  };
}