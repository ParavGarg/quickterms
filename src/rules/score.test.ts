import { describe, expect, it } from 'vitest';
import type { Finding, Severity } from '../types/finding';
import { computeScore } from './score';

function makeFinding(
  id: string,
  severity: Severity,
  title = 'Sample Finding'
): Finding {
  return {
    id,
    title,
    category: 'dark-pattern',
    severity,
    source: 'dom',
    evidence: 'Sample evidence',
    reason: 'Sample plain-English reason.',
    beforeText: 'Before text',
    afterText: 'After text',
  };
}

describe('computeScore', () => {
  it('returns 100 score and 100 confidence when there are no findings', () => {
    expect(computeScore([])).toEqual({
      score: 100,
      confidence: 100,
      manualChecksCount: 0,
    });
  });

  it('applies exact weights (high=15, medium=8, low=3)', () => {
    const findings = [
      makeFinding('f-1', 'high'),
      makeFinding('f-2', 'medium'),
      makeFinding('f-3', 'low'),
    ];

    expect(computeScore(findings)).toEqual({
      score: 74,
      confidence: 100,
      manualChecksCount: 0,
    });
  });

  it('counts needs-manual-check findings at half weight and reduces confidence', () => {
    const findings = [
      makeFinding('f-1', 'high'), // -15
      makeFinding('needs-manual-check-data-sharing-1', 'medium'), // -4
      makeFinding('needs-manual-check-cancel-1', 'low'), // -1.5
    ];

    // 100 - 20.5 = 79.5 -> rounds to 80; confidence = 100 - 30 = 70
    expect(computeScore(findings)).toEqual({
      score: 80,
      confidence: 70,
      manualChecksCount: 2,
    });
  });

  it('floors score at 0 even with many high-severity findings', () => {
    const manyHigh = Array.from({ length: 10 }, (_, idx) =>
      makeFinding(`high-${idx}`, 'high')
    );

    const result = computeScore(manyHigh);
    expect(result.score).toBe(0);
    expect(result.confidence).toBe(100);
    expect(result.manualChecksCount).toBe(0);
  });
});