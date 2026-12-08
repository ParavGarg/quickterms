// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { runAll } from './runAll';

function parseHtml(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('runAll', () => {
  it('combines DOM, Terms, and Contradiction findings and computes score + confidence', () => {
    const doc = parseHtml(`
      <form>
        <label>
          <input type="checkbox" name="partner_offers" checked />
          Share my email with partner brands for promotional offers
        </label>
      </form>
    `);

    const termsText = `
      We never share your personal data with third parties.
      You can cancel anytime from your account.
      Your subscription will automatically renew each month.
    `;

    const result = runAll({ doc, termsText });

    const ids = result.findings.map((f) => f.id);
    expect(ids).toContain('pre-ticked-checkbox-1');
    expect(ids).toContain('terms-auto-renewal-1');
    expect(ids).toContain('contradiction-data-sharing-1');
    expect(ids).toContain('needs-manual-check-cancel-anytime-1');

    expect(result.manualChecksCount).toBe(1);
    expect(result.confidence).toBe(85);
    expect(result.score).toBeLessThan(100);
    expect(result.score).toBeGreaterThanOrEqual(0);
  });

  it('returns 100 score and 0 findings on clean HTML and clean Terms', () => {
    const doc = parseHtml(`
      <form>
        <label><input type="checkbox" name="promo" /> Email offers</label>
      </form>
    `);

    const result = runAll({
      doc,
      termsText: 'Orders ship within 3 business days across India.',
    });

    expect(result).toEqual({
      findings: [],
      score: 100,
      confidence: 100,
      manualChecksCount: 0,
    });
  });
});