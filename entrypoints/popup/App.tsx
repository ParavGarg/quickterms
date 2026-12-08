import { useEffect, useState } from 'react';
import { FindingCard } from '../../src/components/FindingCard';
import { ScoreRing } from '../../src/components/ScoreRing';
import { detectContradictions } from '../../src/rules/contradictions';
import { computeScore } from '../../src/rules/score';
import { analyzeTerms } from '../../src/rules/termsAnalyzer';
import type { Severity } from '../../src/types/finding';
import {
  buildScanSummary,
  formatPlainTextReport,
  type ScanResult,
} from '../../src/utils/report';

const STORAGE_KEY = 'quickterms_last_scan';
const RESTRICTED_PREFIXES = [
  'chrome://',
  'edge://',
  'about:',
  'file://',
  'chrome-extension://',
];

const SEVERITY_ORDER: Record<Severity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

type ActiveTab = 'results' | 'paste';

interface ContentScanResponse {
  ok: boolean;
  data?: ScanResult;
  error?: string;
}

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('results');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [pastedTerms, setPastedTerms] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');

  useEffect(() => {
    browser.storage.local
      .get(STORAGE_KEY)
      .then((stored) => {
        const saved = stored[STORAGE_KEY] as ScanResult | undefined;
        if (saved) {
          setScanResult(saved);
        }
      })
      .catch(() => {
        // Ignore storage read errors on initial load
      });
  }, []);

  async function persistScan(result: ScanResult) {
    setScanResult(result);
    try {
      await browser.storage.local.set({ [STORAGE_KEY]: result });
    } catch {
      // Non-fatal if storage quota is unavailable
    }
  }

  async function handleScanPage() {
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const tabs = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });
      const currentTab = tabs[0];

      if (!currentTab?.id || !currentTab.url) {
        setErrorMessage('Could not access the active browser tab.');
        return;
      }

      if (
        RESTRICTED_PREFIXES.some((prefix) =>
          currentTab.url?.startsWith(prefix)
        )
      ) {
        setErrorMessage(
          'Cannot scan browser system or restricted pages (like chrome://). Open a regular website tab (https://...) and try again.'
        );
        return;
      }

      const response = (await browser.tabs.sendMessage(currentTab.id, {
        type: 'QUICKTERMS_SCAN_PAGE',
      })) as ContentScanResponse | undefined;

      if (!response?.ok || !response.data) {
        setErrorMessage(
          response?.error ??
            'Could not read this page. Refresh the tab (F5) and try scanning again.'
        );
        return;
      }

      await persistScan(response.data);
      setActiveTab('results');
    } catch {
      setErrorMessage(
        'Could not connect to this page. Refresh the webpage tab (F5) once and click Scan this page again.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleMergePastedTerms() {
    const trimmed = pastedTerms.trim();
    if (!trimmed) {
      setErrorMessage('Paste some Terms of Service or policy text first.');
      return;
    }

    setErrorMessage(null);

    const existingDomFindings = (scanResult?.findings ?? []).filter(
      (f) => f.source === 'dom' && !f.id.startsWith('contradiction-')
    );

    const termsFindings = analyzeTerms(trimmed);
    const contradictionFindings = detectContradictions(
      trimmed,
      existingDomFindings
    );

    const mergedFindings = [
      ...contradictionFindings,
      ...existingDomFindings,
      ...termsFindings,
    ].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

    const scoreSummary = computeScore(mergedFindings);

    const mergedScan: ScanResult = {
      pageTitle: scanResult?.pageTitle ?? 'Pasted Terms Analysis',
      url: scanResult?.url ?? 'Manual text paste',
      scannedAt: new Date().toISOString(),
      formCount: scanResult?.formCount ?? 0,
      score: scoreSummary.score,
      confidence: scoreSummary.confidence,
      manualChecksCount: scoreSummary.manualChecksCount,
      summary: buildScanSummary(mergedFindings, scoreSummary.manualChecksCount),
      policyNotice: 'Merged with pasted Terms/Policy text.',
      findings: mergedFindings,
    };

    await persistScan(mergedScan);
    setActiveTab('results');
  }

  async function handleCopyReport() {
    if (!scanResult) return;

    try {
      const report = formatPlainTextReport(scanResult);
      await navigator.clipboard.writeText(report);
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setErrorMessage('Could not copy report to clipboard.');
    }
  }

  return (
    <div className="flex w-[384px] flex-col bg-[#13121B] text-[#E4E1EE] antialiased">
      {/* 1. Compact Sticky Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[#464555] bg-[#1B1B24] px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#4F46E5] text-white">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="m9 12 2 2 4-4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="text-[16px] font-semibold tracking-tight text-[#E4E1EE]">
            QuickTerms
          </span>
        </div>

        <button
          type="button"
          onClick={handleScanPage}
          disabled={isLoading}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#4D44E3] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg
            className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="4" />
            <path d="M12 12 18.5 5.5" strokeLinecap="round" />
          </svg>
          <span>{isLoading ? 'Scanning...' : 'Scan this page'}</span>
        </button>
      </header>

      {/* Main Popup Body */}
      <main className="flex max-h-[500px] flex-col gap-3 overflow-y-auto px-4 py-3">
        {/* 2. Segmented Tab Bar */}
        <div
          role="tablist"
          aria-label="Scanner mode"
          className="grid grid-cols-2 gap-1 rounded-lg border border-[#464555] bg-[#0E0D16] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'results'}
            onClick={() => setActiveTab('results')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-center text-[12px] font-medium transition-colors ${
              activeTab === 'results'
                ? 'bg-[#2A2933] text-[#E4E1EE] shadow-xs'
                : 'text-[#C7C4D8] hover:text-[#E4E1EE]'
            }`}
          >
            Results ({scanResult?.findings.length ?? 0})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'paste'}
            onClick={() => setActiveTab('paste')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-center text-[12px] font-medium transition-colors ${
              activeTab === 'paste'
                ? 'bg-[#2A2933] text-[#E4E1EE] shadow-xs'
                : 'text-[#C7C4D8] hover:text-[#E4E1EE]'
            }`}
          >
            Paste Terms
          </button>
        </div>

        {errorMessage && (
          <div className="rounded-lg border border-[#FFB4AB] bg-[#93000A] px-3 py-2 text-[12px] text-[#FFDAD6]">
            {errorMessage}
          </div>
        )}

        {isLoading && (
          <div className="rounded-xl border border-[#4F46E5] bg-[#1F1F28] p-3 text-center text-[12px] font-medium text-[#C3C0FF]">
            Scanning live page DOM and checking same-origin policy links...
          </div>
        )}

        {activeTab === 'results' ? (
          scanResult ? (
            <>
              {/* 3. Active Page Bar */}
              <section
                aria-label="Active page"
                className="flex flex-col gap-2 rounded-lg border border-[#464555] bg-[#1B1B24] px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <svg
                        className="h-3.5 w-3.5 shrink-0 text-[#918FA1]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
                      </svg>
                      <p className="truncate text-[14px] font-semibold text-[#E4E1EE]">
                        {scanResult.pageTitle}
                      </p>
                    </div>
                    <p className="truncate font-mono text-[11px] text-[#C7C4D8]">
                      {scanResult.url}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyReport}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#464555] bg-[#1F1F28] px-2.5 py-1.5 text-[12px] font-medium text-[#E4E1EE] transition-colors hover:bg-[#2A2933]"
                  >
                    <svg
                      className="h-3.5 w-3.5 text-[#C7C4D8]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <rect x="9" y="9" width="13" height="13" rx="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    <span>
                      {copyStatus === 'copied' ? 'Copied' : 'Copy report'}
                    </span>
                  </button>
                </div>

                {scanResult.policyNotice && (
                  <p className="border-t border-[#464555]/60 pt-1.5 text-[11px] leading-snug text-[#C3C0FF]">
                    {scanResult.policyNotice}
                  </p>
                )}
              </section>

              {/* 4. Readiness Score Hero Card */}
              <ScoreRing
                score={scanResult.score}
                summary={scanResult.summary}
                confidence={scanResult.confidence}
                manualChecksCount={scanResult.manualChecksCount}
              />

              {/* 5. Finding Cards */}
              {scanResult.findings.length === 0 ? (
                <div className="rounded-xl border border-[#059669] bg-[#1B1B24] p-4 text-center text-[12px] text-[#A7F3D0]">
                  No pre-ticked dark patterns or risky policy clauses detected.
                </div>
              ) : (
                <section aria-label="Findings" className="flex flex-col gap-3">
                  {scanResult.findings.map((finding) => (
                    <FindingCard key={finding.id} finding={finding} />
                  ))}
                </section>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-[#464555] bg-[#1B1B24] p-6 text-center">
              <p className="text-[14px] font-semibold text-[#E4E1EE]">
                No scan yet
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#C7C4D8]">
                Click <strong className="text-[#E4E1EE]">Scan this page</strong>{' '}
                on any website, or switch to{' '}
                <strong className="text-[#E4E1EE]">Paste Terms</strong> to
                check a policy directly.
              </p>
            </div>
          )
        ) : (
          <section className="flex flex-col gap-3 rounded-xl border border-[#464555] bg-[#1B1B24] p-4 shadow-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="terms-input"
                className="text-[14px] font-semibold text-[#E4E1EE]"
              >
                Paste Terms or Checkout Copy
              </label>
              <p className="text-[12px] text-[#C7C4D8]">
                Run a pre-audit check on draft terms, subscription disclosures,
                or modal copy.
              </p>
            </div>
            <textarea
              id="terms-input"
              rows={6}
              value={pastedTerms}
              onChange={(e) => setPastedTerms(e.target.value)}
              placeholder="Paste Terms of Service or checkout consent text here..."
              className="w-full rounded-lg border border-[#464555] bg-[#0E0D16] p-3 text-[13px] text-[#E4E1EE] placeholder:text-[#918FA1] focus:border-[#C3C0FF] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleMergePastedTerms}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 py-2 text-[12px] font-medium text-white transition-colors hover:bg-[#4D44E3]"
            >
              <span>Analyze &amp; Merge with Results</span>
            </button>
          </section>
        )}
      </main>

      {/* 6. Subtle Footer Disclaimer */}
      <footer className="border-t border-[#464555] bg-[#1B1B24] px-4 py-2 text-center">
        <p className="text-[11px] text-[#918FA1]">
          Pre-audit readiness helper. Not legal advice.
        </p>
      </footer>
    </div>
  );
}

export default App;