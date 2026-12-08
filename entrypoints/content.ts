import { runAll } from '../src/rules/runAll';
import { fetchSameOriginPolicyText } from '../src/rules/termsAnalyzer';
import { buildScanSummary, type ScanResult } from '../src/utils/report';

async function scanLivePage(): Promise<ScanResult> {
  const policyResult = await fetchSameOriginPolicyText(
    document,
    window.location.href
  );

  const fetchedTermsText =
    policyResult.status === 'fetched' ? policyResult.text : '';

  const policyNotice =
    policyResult.status === 'fetched'
      ? `Auto-scanned same-origin policy: ${policyResult.label}`
      : policyResult.message;

  const analysis = runAll({
    doc: document,
    termsText: fetchedTermsText,
  });

  return {
    pageTitle: document.title || 'Untitled Page',
    url: window.location.href,
    scannedAt: new Date().toISOString(),
    formCount: document.querySelectorAll('form').length,
    score: analysis.score,
    confidence: analysis.confidence,
    manualChecksCount: analysis.manualChecksCount,
    summary: buildScanSummary(analysis.findings, analysis.manualChecksCount),
    policyNotice,
    findings: analysis.findings,
  };
}

export default defineContentScript({
  matches: ['<all_urls>'],
  main() {
    browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type === 'QUICKTERMS_SCAN_PAGE') {
        scanLivePage()
          .then((result) => sendResponse({ ok: true, data: result }))
          .catch((err: unknown) =>
            sendResponse({
              ok: false,
              error: err instanceof Error ? err.message : 'Scan failed.',
            })
          );
        return true;
      }

      if (message?.type === 'QUICKTERMS_FETCH_POLICY') {
        fetchSameOriginPolicyText(document, window.location.href).then(
          sendResponse
        );
        return true;
      }

      return false;
    });
  },
});