import { ScanResultSchema, type ScanResult } from '../types/finding';

const rawMockScan: ScanResult = {
  scanId: 'scan-demo-001',
  url: 'https://example-store.in/checkout',
  scannedAt: '2026-12-08T16:15:00.000Z',
  readinessScore: 54,
  summary:
    '6 potential friction points detected across checkout UI and terms text. Fixing the 2 high-severity billing and renewal issues first will raise readiness significantly.',
  disclaimer:
    'Pre-audit readiness helper only. This output is not legal advice or an official certification.',
  findings: [
    {
      id: 'finding-1',
      title: 'Silent Auto-Renewal After Free Trial',
      category: 'auto-renewal',
      severity: 'high',
      source: 'text',
      evidence:
        'After your 7-day free trial ends, your card will automatically be charged ₹999/month until cancelled via email.',
      reason:
        'Auto-charging after a trial without an explicit reminder or one-click cancellation flow commonly triggers billing disputes and dark-pattern flags.',
      beforeText:
        'Your card will automatically be charged ₹999/month until cancelled via email.',
      afterText:
        'We will send a reminder 48 hours before your 7-day trial ends. Cancel anytime in one click from Account > Billing before renewal.',
    },
    {
      id: 'finding-2',
      title: 'Drip Pricing Platform Fee Added at Final Step',
      category: 'hidden-fees',
      severity: 'high',
      source: 'dom',
      evidence: 'Platform & Handling Fee: ₹149 (added on payment step)',
      selector: '.checkout-summary .platform-fee-row',
      reason:
        'Revealing mandatory charges only at the final payment screen misleads buyers about the true total price.',
      beforeText:
        'Product page shows ₹1,299; ₹149 mandatory platform fee appears only at payment.',
      afterText:
        'Show the all-inclusive price of ₹1,448 (₹1,299 + ₹149 platform fee) upfront on the product and cart pages.',
    },
    {
      id: 'finding-3',
      title: 'Confirmshaming Opt-Out Link on Discount Modal',
      category: 'dark-pattern',
      severity: 'medium',
      source: 'dom',
      evidence: 'No thanks, I prefer paying full price and losing money.',
      selector: 'button.modal-dismiss-shame',
      reason:
        'Guilt-tripping wording combined with muted 11px grey styling pressures users instead of offering a neutral choice.',
      beforeText: 'No thanks, I prefer paying full price and losing money.',
      afterText: 'No thanks, continue without discount.',
    },
    {
      id: 'finding-4',
      title: 'Pre-Ticked Partner Marketing Checkbox',
      category: 'privacy-consent',
      severity: 'medium',
      source: 'dom',
      evidence:
        '<input type="checkbox" id="partner-marketing" checked /> Share my contact details with partner brands.',
      selector: 'input#partner-marketing',
      reason:
        'Consent for promotional sharing must be an active, unticked opt-in rather than pre-selected by default.',
      beforeText: 'Checked by default during account signup.',
      afterText:
        'Unchecked by default with clear wording: "Send me occasional offers from partner brands."',
    },
    {
      id: 'finding-5',
      title: 'Unilateral Terms and Pricing Changes Without Notice',
      category: 'unilateral-terms',
      severity: 'low',
      source: 'text',
      evidence:
        'We reserve the right to modify subscription fees and these Terms at any time without prior notice to users.',
      reason:
        'Changing active pricing or core rules without advance notice undermines customer trust and transparency.',
      beforeText:
        'We may modify subscription fees and these Terms at any time without prior notice.',
      afterText:
        'We will notify you by email at least 15 days before any fee or material Terms changes take effect.',
    },
    {
      id: 'finding-6',
      title: 'Restrictive Single-City Dispute Jurisdiction',
      category: 'dispute-rights',
      severity: 'low',
      source: 'text',
      evidence:
        'All user disputes shall be resolved exclusively through physical arbitration in a single designated city at the user’s expense.',
      reason:
        'Forcing everyday customers into costly distant proceedings can discourage legitimate support resolution.',
      beforeText:
        'All disputes must be resolved exclusively via in-person arbitration at the user’s expense.',
      afterText:
        'Contact support@example-store.in first for 14-day resolution; unresolved disputes follow applicable consumer jurisdiction rules.',
    },
  ],
};

export const mockScan: ScanResult = ScanResultSchema.parse(rawMockScan);