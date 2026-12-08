import { describe, expect, it } from 'vitest';
import { FindingSchema, type Finding } from '../types/finding';
import { detectContradictions } from './contradictions';

const sampleDomFindings: Finding[] = [
  {
    id: 'pre-ticked-checkbox-1',
    title: 'Pre-Ticked Marketing or Data-Sharing Consent',
    category: 'privacy-consent',
    severity: 'medium',
    source: 'dom',
    selector: 'input[name="partner_offers"]',
    evidence: 'input[name="partner_offers"] — "Share my email with partner brands"',
    reason: 'Pre-ticked partner sharing opts users in by default.',
    beforeText: '<input type="checkbox" name="partner_offers" checked />',
    afterText: '<input type="checkbox" name="partner_offers" />',
  },
  {
    id: 'missing-cancel-1',
    title: 'No Visible Cancel Option',
    category: 'auto-renewal',
    severity: 'high',
    source: 'dom',
    selector: '#billing-panel',
    evidence: 'No visible cancel button found in subscription settings.',
    reason: 'Users cannot easily locate a self-serve cancellation control.',
    beforeText: 'Contact support to manage your plan.',
    afterText: '<button>Cancel Subscription</button>',
  },
  {
    id: 'missing-reject-1',
    title: 'Cookie Banner Without Reject Control',
    category: 'dark-pattern',
    severity: 'high',
    source: 'dom',
    selector: '.cookie-banner',
    evidence: 'Banner shows "Accept All" with no reject control.',
    reason: 'Users lack an equally prominent reject choice.',
    beforeText: '<button>Accept All</button>',
    afterText: '<button>Reject All</button><button>Accept All</button>',
  },
];

describe('detectContradictions', () => {
  it('flags high-severity contradictions when both Terms and DOM have evidence', () => {
    const termsText = `
      We never share your personal data with anyone.
      You can cancel anytime from your account.
      Consent is optional for all visitors.
    `;

    const findings = detectContradictions(termsText, sampleDomFindings);

    expect(findings).toHaveLength(3);
    expect(findings.map((f) => f.id)).toEqual([
      'contradiction-data-sharing-1',
      'contradiction-cancel-anytime-1',
      'contradiction-optional-consent-1',
    ]);

    for (const finding of findings) {
      expect(finding.severity).toBe('high');
      expect(finding.evidence).toContain('Terms say:');
      expect(finding.evidence).toContain('Page shows:');
      expect(() => FindingSchema.parse(finding)).not.toThrow();
    }
  });

  it('returns needs-manual-check when Terms make a claim but DOM has no contradicting evidence', () => {
    const termsText = `
      We never share your personal data.
      You can cancel anytime.
    `;

    const findings = detectContradictions(termsText, []);

    expect(findings).toHaveLength(2);
    expect(findings.map((f) => f.id)).toEqual([
      'needs-manual-check-data-sharing-1',
      'needs-manual-check-cancel-anytime-1',
    ]);

    for (const finding of findings) {
      expect(finding.severity).toBe('low');
      expect(finding.source).toBe('text');
      expect(finding.title).toContain('Needs Manual Check');
      expect(() => FindingSchema.parse(finding)).not.toThrow();
    }
  });

  it('returns no contradictions when Terms make no matching promises', () => {
    const neutralTerms = 'Orders ship within 3 business days across India.';

    expect(detectContradictions(neutralTerms, sampleDomFindings)).toHaveLength(0);
    expect(detectContradictions('', sampleDomFindings)).toHaveLength(0);
  });
});