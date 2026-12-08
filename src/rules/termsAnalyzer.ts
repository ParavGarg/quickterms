import type { Finding, FindingCategory, Severity } from '../types/finding';

interface ClauseRule {
  idPrefix: string;
  title: string;
  category: FindingCategory;
  severity: Severity;
  pattern: RegExp;
  reason: string;
  afterText: string;
}

export interface PolicyLink {
  label: string;
  url: string;
  isSameOrigin: boolean;
}

export type PolicyFetchResult =
  | {
      status: 'fetched';
      url: string;
      label: string;
      text: string;
    }
  | {
      status: 'paste-required';
      links: PolicyLink[];
      message: string;
    }
  | {
      status: 'no-links';
      message: string;
    };

const CLAUSE_RULES: ClauseRule[] = [
  {
    idPrefix: 'terms-ai-data',
    title: 'AI Training or Broad Third-Party Data Sharing',
    category: 'privacy-consent',
    severity: 'high',
    pattern:
      /\b(train(?:ing)?\s+(?:our\s+|any\s+)?(?:ai|artificial intelligence|machine learning|ml|models?)|share\s+(?:your\s+)?(?:personal\s+)?data\s+with\s+(?:third[- ]part(?:y|ies)|partners?|affiliates?)|sell\s+(?:your\s+)?(?:personal\s+)?(?:data|information))\b/i,
    reason:
      'Using customer content to train AI models or sharing personal data with third parties without an explicit opt-in exposes users to unexpected data reuse.',
    afterText:
      'We only use your data to deliver the service. We will not use your content to train AI models or share personal data with third-party marketers unless you explicitly opt in.',
  },
  {
    idPrefix: 'terms-auto-renewal',
    title: 'Auto-Renewal or Difficult Cancellation Process',
    category: 'auto-renewal',
    severity: 'high',
    pattern:
      /\b(auto(?:matically)?[- ]?renew(?:s|ed|al)?|automatically\s+charg(?:e|ed)|cancel\s+(?:only\s+)?(?:by|via)\s+(?:calling|phone|postal\s+mail|emailing\s+support)|no\s+online\s+cancellation)\b/i,
    reason:
      'Silent auto-renewals and offline or friction-heavy cancellation steps trap users in unwanted recurring charges and trigger dark-pattern flags.',
    afterText:
      'We will email you at least 7 days before any renewal charge. You can cancel anytime in one click from Account Settings with no penalty.',
  },
  {
    idPrefix: 'terms-forced-arbitration',
    title: 'Forced Arbitration or Class Action Waiver',
    category: 'dispute-rights',
    severity: 'high',
    pattern:
      /\b((?:binding|mandatory|exclusive)\s+arbitration|waiv(?:e|ing)\s+(?:any\s+|your\s+)?(?:right\s+to\s+)?(?:a\s+)?(?:class\s+action|jury\s+trial|consumer\s+court))\b/i,
    reason:
      'Forcing individual arbitration or waiving collective legal rights makes it harder and costlier for everyday consumers to resolve valid disputes.',
    afterText:
      'Please contact our support team first for a 14-day resolution. If unresolved, you retain all statutory rights to pursue remedies before a competent consumer forum or court.',
  },
  {
    idPrefix: 'terms-unilateral-changes',
    title: 'Unilateral Terms or Pricing Changes Without Notice',
    category: 'dispute-rights',
    severity: 'medium',
    pattern:
      /\b((?:modify|change|update|amend)\s+(?:these\s+terms|pricing|fees|this\s+agreement)\s+(?:at\s+any\s+time\s+)?without\s+(?:prior\s+)?notice|continued\s+use\s+constitutes\s+acceptance\s+of\s+any\s+changes)\b/i,
    reason:
      'Changing rules or fees silently without advance notice removes a user’s chance to review material changes or cancel before they take effect.',
    afterText:
      'We will notify you by email at least 15 days before any material change to pricing or Terms takes effect, giving you the option to cancel before the new terms apply.',
  },
];

const POLICY_LINK_PATTERN =
  /\b(terms(?:\s+of\s+(?:service|use)|(?:\s*&|\s+and)\s+conditions)?|privacy(?:\s+policy)?|refund\s+policy|legal)\b/i;

function splitSentences(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((segment) => segment.replace(/\s+/g, ' ').trim())
    .filter((segment) => segment.length > 0);
}

export function analyzeTerms(text: string): Finding[] {
  if (!text.trim()) {
    return [];
  }

  const sentences = splitSentences(text);
  const findings: Finding[] = [];

  for (const rule of CLAUSE_RULES) {
    const matchedSentence = sentences.find((sentence) =>
      rule.pattern.test(sentence)
    );
    if (!matchedSentence) {
      continue;
    }

    findings.push({
      id: `${rule.idPrefix}-1`,
      title: rule.title,
      category: rule.category,
      severity: rule.severity,
      source: 'text',
      evidence: matchedSentence,
      reason: rule.reason,
      beforeText: matchedSentence,
      afterText: rule.afterText,
    });
  }

  return findings;
}

export function findPolicyLinks(doc: Document, baseUrl: string): PolicyLink[] {
  let baseOrigin: string;
  try {
    baseOrigin = new URL(baseUrl).origin;
  } catch {
    return [];
  }

  const anchors = Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href]'));
  const seen = new Set<string>();
  const links: PolicyLink[] = [];

  for (const anchor of anchors) {
    const rawHref = anchor.getAttribute('href')?.trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) {
      continue;
    }

    const label = anchor.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    if (!POLICY_LINK_PATTERN.test(label) && !POLICY_LINK_PATTERN.test(rawHref)) {
      continue;
    }

    let resolved: URL;
    try {
      resolved = new URL(rawHref, baseUrl);
    } catch {
      continue;
    }

    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      continue;
    }

    const normalizedUrl = resolved.href;
    if (seen.has(normalizedUrl)) {
      continue;
    }
    seen.add(normalizedUrl);

    links.push({
      label: label || normalizedUrl,
      url: normalizedUrl,
      isSameOrigin: resolved.origin === baseOrigin,
    });
  }

  return links;
}

function extractReadableText(html: string): string {
  if (typeof DOMParser !== 'undefined') {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    parsed
      .querySelectorAll('script, style, noscript, svg')
      .forEach((el) => el.remove());
    return (parsed.body?.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchSameOriginPolicyText(
  doc: Document,
  baseUrl: string,
  fetchImpl: typeof fetch = globalThis.fetch
): Promise<PolicyFetchResult> {
  const links = findPolicyLinks(doc, baseUrl);

  if (links.length === 0) {
    return {
      status: 'no-links',
      message:
        'No Terms or Privacy links were found on this page. Paste the policy text in the "Paste Terms text" tab to scan it.',
    };
  }

  const sameOriginLink = links.find((link) => link.isSameOrigin);
  if (!sameOriginLink) {
    return {
      status: 'paste-required',
      links,
      message:
        'The Terms/Privacy link is on a different domain and cannot be fetched automatically. Open the link and paste its text into the "Paste Terms text" tab.',
    };
  }

  try {
    const response = await fetchImpl(sameOriginLink.url);
    if (!response.ok) {
      return {
        status: 'paste-required',
        links,
        message:
          'Could not fetch the linked policy page automatically. Please open it and paste the text into the "Paste Terms text" tab.',
      };
    }

    const html = await response.text();
    const text = extractReadableText(html);

    if (!text) {
      return {
        status: 'paste-required',
        links,
        message:
          'The linked policy page had no readable text (it may load dynamically). Please copy and paste its text into the "Paste Terms text" tab.',
      };
    }

    return {
      status: 'fetched',
      url: sameOriginLink.url,
      label: sameOriginLink.label,
      text,
    };
  } catch {
    return {
      status: 'paste-required',
      links,
      message:
        'Fetching the linked policy page failed. Please open it and paste the text into the "Paste Terms text" tab.',
    };
  }
}