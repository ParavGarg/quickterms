// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { FindingSchema } from '../types/finding';
import { detect } from './preTickedCheckbox';

function parseHtml(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('preTickedCheckbox detector', () => {
  it('flags pre-ticked paid add-on and marketing consent checkboxes', () => {
    const riskyHtml = `
      <form id="checkout-form">
        <label for="shipping-protect">
          Add Shipping Protection Insurance (₹99)
        </label>
        <input type="checkbox" id="shipping-protect" name="insurance" checked />

        <label>
          <input type="checkbox" name="partner_offers" checked />
          Share my email with partner brands for promotional offers
        </label>
      </form>
    `;

    const findings = detect(parseHtml(riskyHtml));

    expect(findings).toHaveLength(2);
    const [first, second] = findings;
    if (!first || !second) {
      throw new Error('Expected 2 findings');
    }

    expect(first).toMatchObject({
      category: 'dark-pattern',
      severity: 'high',
      source: 'dom',
      selector: 'input#shipping-protect',
    });
    expect(first.evidence).toContain('Shipping Protection Insurance');
    expect(first.reason.length).toBeGreaterThan(20);
    expect(first.beforeText).toContain('checked');
    expect(first.afterText).not.toContain('checked');

    expect(second).toMatchObject({
      category: 'privacy-consent',
      severity: 'medium',
      source: 'dom',
      selector: 'input[type="checkbox"][name="partner_offers"]',
    });

    for (const finding of findings) {
      expect(() => FindingSchema.parse(finding)).not.toThrow();
    }
  });

  it('does not flag unchecked opt-ins or harmless functional checkboxes', () => {
    const cleanHtml = `
      <form id="clean-checkout">
        <label for="promo-opt-in">
          Send me occasional promotional offers via email
        </label>
        <input type="checkbox" id="promo-opt-in" name="promo" />

        <label for="same-address">
          Billing address is the same as shipping address
        </label>
        <input type="checkbox" id="same-address" checked />
      </form>
    `;

    const findings = detect(parseHtml(cleanHtml));

    expect(findings).toHaveLength(0);
  });
});