// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { FindingSchema } from '../types/finding';
import {
  analyzeTerms,
  fetchSameOriginPolicyText,
  findPolicyLinks,
} from './termsAnalyzer';

function parseHtml(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('analyzeTerms', () => {
  it('detects all 4 risky clause categories with matched sentence evidence and safer rewrites', () => {
    const riskyTerms = `
      Welcome to DemoStore.
      We may use your uploaded content for training our AI models and share your personal data with third-party partners.
      Your subscription will automatically renew each month, and you can cancel only by calling support.
      All disputes are subject to mandatory arbitration, and you waive any right to a class action.
      We reserve the right to modify these terms at any time without prior notice.
    `;

    const findings = analyzeTerms(riskyTerms);

    expect(findings).toHaveLength(4);
    expect(findings.map((f) => f.id)).toEqual([
      'terms-ai-data-1',
      'terms-auto-renewal-1',
      'terms-forced-arbitration-1',
      'terms-unilateral-changes-1',
    ]);

    for (const finding of findings) {
      expect(finding.source).toBe('text');
      expect(finding.evidence).toBe(finding.beforeText);
      expect(finding.reason.length).toBeGreaterThan(20);
      expect(finding.afterText.length).toBeGreaterThan(20);
      expect(() => FindingSchema.parse(finding)).not.toThrow();
    }
  });

  it('returns no findings for fair, consumer-friendly terms', () => {
    const cleanTerms = `
      We only use your order details to ship your items.
      You can cancel your plan anytime in one click from your account settings.
      We will email you 15 days before any policy update takes effect.
    `;

    expect(analyzeTerms(cleanTerms)).toHaveLength(0);
  });
});

describe('policy link discovery and same-origin fetch helper', () => {
  it('fetches policy text when a same-origin Terms link exists', async () => {
    const doc = parseHtml(`
      <footer>
        <a href="/terms">Terms of Service</a>
      </footer>
    `);

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      text: async () =>
        '<html><body><main><p>Your plan will automatically renew every month.</p></main></body></html>',
    }) as unknown as typeof fetch;

    const result = await fetchSameOriginPolicyText(
      doc,
      'https://shop.example.in/checkout',
      mockFetch
    );

    expect(mockFetch).toHaveBeenCalledWith('https://shop.example.in/terms');
    expect(result.status).toBe('fetched');
    if (result.status === 'fetched') {
      expect(result.text).toContain('automatically renew');
    }
  });

  it('asks the user to paste text when policy links are cross-origin', async () => {
    const doc = parseHtml(`
      <footer>
        <a href="https://legal.otherdomain.com/privacy">Privacy Policy</a>
      </footer>
    `);

    const links = findPolicyLinks(doc, 'https://shop.example.in/checkout');
    expect(links).toHaveLength(1);
    expect(links[0]?.isSameOrigin).toBe(false);

    const mockFetch = vi.fn() as unknown as typeof fetch;
    const result = await fetchSameOriginPolicyText(
      doc,
      'https://shop.example.in/checkout',
      mockFetch
    );

    expect(mockFetch).not.toHaveBeenCalled();
    expect(result.status).toBe('paste-required');
    if (result.status === 'paste-required') {
      expect(result.message.toLowerCase()).toContain('paste');
    }
  });
});