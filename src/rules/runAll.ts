import type { Finding, Severity } from '../types/finding';
import { detectContradictions } from './contradictions';
import { detect as detectPreTickedCheckboxes } from './preTickedCheckbox';
import { computeScore, type ScoreResult } from './score';
import { analyzeTerms } from './termsAnalyzer';

export interface RunAllInput {
  doc?: Document | null;
  termsText?: string;
}

export interface RunAllResult extends ScoreResult {
  findings: Finding[];
}

const SEVERITY_ORDER: Record<Severity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function runAll({ doc = null, termsText = '' }: RunAllInput): RunAllResult {
  const domFindings = doc ? detectPreTickedCheckboxes(doc) : [];
  const termsFindings = termsText.trim() ? analyzeTerms(termsText) : [];
  const contradictionFindings = termsText.trim()
    ? detectContradictions(termsText, domFindings)
    : [];

  const findings = [
    ...contradictionFindings,
    ...domFindings,
    ...termsFindings,
  ].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const scoreSummary = computeScore(findings);

  return {
    findings,
    ...scoreSummary,
  };
}