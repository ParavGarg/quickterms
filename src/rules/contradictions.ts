import type { Finding, FindingCategory } from '../types/finding';

interface ContradictionRule {
  key: string;
  category: FindingCategory;
  termsClaimPattern: RegExp;
  domMatchPattern: RegExp;
  contradictionTitle: string;
  contradictionReason: string;
  contradictionAfterText: string;
  manualCheckTitle: string;
  manualCheckReason: string;
  manualCheckAfterText: string;
}

const CONTRADICTION_RULES: ContradictionRule[] = [
  {
    key: 'data-sharing',
    category: 'privacy-consent',
    termsClaimPattern:
      /\b(we\s+(?:never|do\s+not|don't)\s+(?:share|sell)\s+(?:your\s+)?(?:personal\s+)?data|no\s+third[- ]party\s+(?:tracking|trackers?|data\s+sharing))\b/i,
    domMatchPattern:
      /\b(partner|third[- ]party|tracker|pixel|analytics|marketing|share\s+my|data[- ]sharing)\b/i,
    contradictionTitle:
      'Contradiction: Terms Promise No Data Sharing, But Page Shares or Tracks Data',
    contradictionReason:
      'Your policy claims data is never shared, yet the live page contains pre-ticked partner sharing or third-party tracking scripts. Misleading privacy promises create high compliance and trust risk.',
    contradictionAfterText:
      'Remove pre-ticked partner checkboxes and block third-party trackers until explicit opt-in, or update your Privacy Policy to accurately disclose every third-party integration.',
    manualCheckTitle:
      'No-Data-Sharing Claim (Needs Manual Check)',
    manualCheckReason:
      'Your Terms promise not to share user data. No contradicting checkbox or tracker was detected on this screen, so verify server-side analytics, SDKs, and backend data pipelines manually.',
    manualCheckAfterText:
      'Audit backend webhooks, CRM syncs, and ad SDKs to confirm no personal data is transmitted to third parties without user consent.',
  },
  {
    key: 'cancel-anytime',
    category: 'auto-renewal',
    termsClaimPattern:
      /\b(cancel\s+(?:at\s+)?any\s*time|one[- ]click\s+cancell?ation|easy\s+cancell?ation|no[- ]hassle\s+cancell?ation)\b/i,
    domMatchPattern:
      /\b(no\s+visible\s+cancel|missing\s+cancel|hard\s+to\s+cancel|no\s+cancel\s+(?:button|option|link)|roach\s+motel)\b/i,
    contradictionTitle:
      'Contradiction: Terms Promise "Cancel Anytime", But No Visible Cancel Option Found',
    contradictionReason:
      'Advertising effortless cancellation while hiding or omitting the cancel control in the UI traps subscribers and is a classic subscription dark pattern.',
    contradictionAfterText:
      'Add a clearly visible "Cancel Subscription" button inside Account & Billing settings that completes cancellation online in the same number of steps as signup.',
    manualCheckTitle:
      '"Cancel Anytime" Claim (Needs Manual Check)',
    manualCheckReason:
      'Your Terms promise anytime cancellation, and no missing-cancel DOM issue was flagged on this specific page. Manually verify that logged-in account settings provide a working self-serve cancel button.',
    manualCheckAfterText:
      'Confirm that a logged-in subscriber can locate and complete cancellation online without calling or emailing support.',
  },
  {
    key: 'optional-consent',
    category: 'dark-pattern',
    termsClaimPattern:
      /\b(consent\s+is\s+(?:completely\s+)?optional|cookies?\s+are\s+optional|you\s+(?:may|can)\s+(?:reject|decline|opt\s*out)\s+(?:of\s+)?(?:non[- ]essential\s+)?(?:cookies?|consent))\b/i,
    domMatchPattern:
      /\b(no\s+reject|missing\s+reject|missing\s+decline|no\s+opt[- ]out|forced\s+consent|cookie\s+banner\s+without\s+reject)\b/i,
    contradictionTitle:
      'Contradiction: Terms Say Consent Is Optional, But Page Has No Reject Control',
    contradictionReason:
      'Stating that consent is optional while only giving users an "Accept" button denies meaningful choice and violates fair consent standards.',
    contradictionAfterText:
      'Place an equally prominent "Reject All" or "Decline" button directly beside "Accept All" on the first layer of the consent banner.',
    manualCheckTitle:
      'Optional Consent Claim (Needs Manual Check)',
    manualCheckReason:
      'Your Terms state that consent is optional, and no missing-reject banner was flagged on this screen. Manually test the first-visit cookie/consent banner in an incognito tab to confirm a clear Reject control appears.',
    manualCheckAfterText:
      'Test a fresh incognito visit to ensure non-essential cookies stay off until accepted and a clear Reject button is visible on load.',
  },
];

function splitSentences(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((segment) => segment.replace(/\s+/g, ' ').trim())
    .filter((segment) => segment.length > 0);
}

function findMatchingDomFinding(
  domFindings: Finding[],
  pattern: RegExp
): Finding | undefined {
  return domFindings.find((finding) => {
    const combined = `${finding.id} ${finding.title} ${finding.evidence} ${finding.reason}`;
    return pattern.test(combined);
  });
}

export function detectContradictions(
  termsText: string,
  domFindings: Finding[]
): Finding[] {
  if (!termsText.trim()) {
    return [];
  }

  const sentences = splitSentences(termsText);
  const results: Finding[] = [];

  for (const rule of CONTRADICTION_RULES) {
    const claimedSentence = sentences.find((sentence) =>
      rule.termsClaimPattern.test(sentence)
    );
    if (!claimedSentence) {
      continue;
    }

    const matchingDom = findMatchingDomFinding(domFindings, rule.domMatchPattern);

    if (matchingDom) {
      results.push({
        id: `contradiction-${rule.key}-1`,
        title: rule.contradictionTitle,
        category: rule.category,
        severity: 'high',
        source: 'dom',
        selector: matchingDom.selector,
        evidence: `Terms say: "${claimedSentence}" | Page shows: ${matchingDom.evidence}`,
        reason: rule.contradictionReason,
        beforeText: `Terms: "${claimedSentence}" vs UI: ${matchingDom.evidence}`,
        afterText: rule.contradictionAfterText,
      });
    } else {
      results.push({
        id: `needs-manual-check-${rule.key}-1`,
        title: rule.manualCheckTitle,
        category: rule.category,
        severity: 'low',
        source: 'text',
        evidence: `Terms say: "${claimedSentence}" (no contradicting DOM evidence found on this page)`,
        reason: rule.manualCheckReason,
        beforeText: claimedSentence,
        afterText: rule.manualCheckAfterText,
      });
    }
  }

  return results;
}