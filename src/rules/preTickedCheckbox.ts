import type { Finding, FindingCategory, Severity } from '../types/finding';

const PAID_ADDON_PATTERN =
  /\b(insurance|protection|warranty|donation|tip|priority|express|add-?on|membership|auto-?renew|subscription|fee|plan|protect)\b|₹|\$|rs\.?\s*\d/i;

const MARKETING_CONSENT_PATTERN =
  /\b(marketing|newsletter|promotional|promo|offers?|partner|third[- ]party|share my|whatsapp|sms|updates|deals)\b/i;

function buildSelector(input: HTMLInputElement, index: number): string {
  if (input.id) {
    return `input#${input.id}`;
  }
  if (input.name) {
    return `input[type="checkbox"][name="${input.name}"]`;
  }
  return `input[type="checkbox"]:nth-of-type(${index + 1})`;
}

function getLabelText(doc: Document, input: HTMLInputElement): string {
  if (input.id) {
    const matchingLabel = Array.from(doc.querySelectorAll('label')).find(
      (label) => label.htmlFor === input.id
    );
    const text = matchingLabel?.textContent?.trim();
    if (text) return text;
  }

  const wrappingLabel = input.closest('label')?.textContent?.trim();
  if (wrappingLabel) return wrappingLabel;

  const ariaLabel = input.getAttribute('aria-label')?.trim();
  if (ariaLabel) return ariaLabel;

  const parentText = input.parentElement?.textContent?.trim() ?? '';
  return parentText.slice(0, 160);
}

function classifyCheckbox(labelText: string): {
  category: FindingCategory;
  severity: Severity;
  title: string;
  reason: string;
} | null {
  if (PAID_ADDON_PATTERN.test(labelText)) {
    return {
      category: 'dark-pattern',
      severity: 'high',
      title: 'Pre-Ticked Paid Add-On or Protection Checkbox',
      reason:
        'Pre-selecting paid extras, insurance, donations, or recurring plans adds unintended items to a customer’s cart (basket sneaking) without active consent.',
    };
  }

  if (MARKETING_CONSENT_PATTERN.test(labelText)) {
    return {
      category: 'privacy-consent',
      severity: 'medium',
      title: 'Pre-Ticked Marketing or Data-Sharing Consent',
      reason:
        'Promotional messages and partner data sharing require a clear, unticked opt-in choice rather than opting users in by default.',
    };
  }

  return null;
}

export function detect(doc: Document): Finding[] {
  const checkboxes = Array.from(
    doc.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
  );
  const findings: Finding[] = [];

  checkboxes.forEach((input, index) => {
    const isPreChecked = input.checked || input.hasAttribute('checked');
    if (!isPreChecked || input.disabled) {
      return;
    }

    const labelText = getLabelText(doc, input);
    if (!labelText) {
      return;
    }

    const match = classifyCheckbox(labelText);
    if (!match) {
      return;
    }

    const selector = buildSelector(input, index);
    const idAttr = input.id ? ` id="${input.id}"` : '';
    const nameAttr = input.name ? ` name="${input.name}"` : '';

    findings.push({
      id: `pre-ticked-checkbox-${findings.length + 1}`,
      title: match.title,
      category: match.category,
      severity: match.severity,
      source: 'dom',
      selector,
      evidence: `${selector} — "${labelText}"`,
      reason: match.reason,
      beforeText: `<input type="checkbox"${idAttr}${nameAttr} checked /> ${labelText}`,
      afterText: `<input type="checkbox"${idAttr}${nameAttr} /> ${labelText}`,
    });
  });

  return findings;
}