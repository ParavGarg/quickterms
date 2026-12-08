import type { Finding } from '../types/finding';

export interface ScanResult {
  pageTitle: string;
  url: string;
  scannedAt: string;
  formCount: number;
  score: number;
  confidence: number;
  manualChecksCount: number;
  summary: string;
  policyNotice?: string;
  findings: Finding[];
}

export function buildScanSummary(
  findings: Finding[],
  manualChecksCount: number
): string {
  const highCount = findings.filter((f) => f.severity === 'high').length;
  const mediumCount = findings.filter((f) => f.severity === 'medium').length;

  if (findings.length === 0) {
    return 'No obvious dark patterns or risky policy clauses detected on this scan.';
  }

  const parts: string[] = [];
  if (highCount > 0) parts.push(`${highCount} high-risk`);
  if (mediumCount > 0) parts.push(`${mediumCount} medium-risk`);
  if (manualChecksCount > 0) parts.push(`${manualChecksCount} manual-check`);

  return `Found ${findings.length} total item${findings.length === 1 ? '' : 's'} (${parts.join(', ')}).`;
}

export function formatPlainTextReport(scan: ScanResult): string {
  const lines: string[] = [
    'QUICKTERMS PRE-AUDIT READINESS REPORT',
    '=====================================',
    `Page: ${scan.pageTitle}`,
    `URL: ${scan.url}`,
    `Scanned At: ${new Date(scan.scannedAt).toLocaleString()}`,
    `Readiness Score: ${scan.score} / 100`,
    `Confidence: ${scan.confidence}% (${scan.manualChecksCount} item${scan.manualChecksCount === 1 ? '' : 's'} need manual/backend verification)`,
    `Summary: ${scan.summary}`,
  ];

  if (scan.policyNotice) {
    lines.push(`Policy Check: ${scan.policyNotice}`);
  }

  lines.push('', 'FINDINGS', '--------');

  if (scan.findings.length === 0) {
    lines.push('No issues flagged.');
  } else {
    scan.findings.forEach((finding, index) => {
      lines.push(
        `${index + 1}. [${finding.severity.toUpperCase()}] ${finding.title}`,
        `   Category: ${finding.category} | Source: ${finding.source}`,
        `   Evidence: ${finding.evidence}`,
        `   Why it matters: ${finding.reason}`,
        `   Before: ${finding.beforeText}`,
        `   After:  ${finding.afterText}`,
        ''
      );
    });
  }

  lines.push(
    'Disclaimer: Pre-audit readiness helper. Not legal advice or an official certification.'
  );

  return lines.join('\n');
}