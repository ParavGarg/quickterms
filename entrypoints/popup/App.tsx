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
    <div className="flex w-[380px] flex-col bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <div>
          <h1 className="text-sm font-bold tracking-tight text-slate-900">
            QuickTerms
          </h1>
          <p className="text-[11px] text-slate-500">
            Pre-Audit Readiness Helper
          </p>
        </div>

        <button
          type="button"
          onClick={handleScanPage}
          disabled={isLoading}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? 'Scanning...' : 'Scan this page'}
        </button>
      </header>

      {/* Tabs */}
      <nav className="flex border-b border-slate-200 bg-white px-4">
        <button
          type="button"
          onClick={() => setActiveTab('results')}
          className={`border-b-2 px-3 py-2 text-xs font-semibold transition ${
            activeTab === 'results'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Results ({scanResult?.findings.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('paste')}
          className={`border-b-2 px-3 py-2 text-xs font-semibold transition ${
            activeTab === 'paste'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Paste Terms text
        </button>
      </nav>

      {/* Main Content */}
      <main className="max-h-[460px] space-y-3 overflow-y-auto p-4">
        {errorMessage && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errorMessage}
          </div>
        )}

        {isLoading && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-center text-xs font-medium text-indigo-700">
            Scanning live page DOM and checking same-origin policy links...
          </div>
        )}

        {activeTab === 'results' ? (
          scanResult ? (
            <>
              {/* Active Tab Metadata & Copy Button */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-indigo-950">
                      {scanResult.pageTitle}
                    </p>
                    <p className="truncate text-[11px] text-indigo-700">
                      {scanResult.url}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyReport}
                    className="shrink-0 rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    {copyStatus === 'copied' ? 'Copied!' : 'Copy full report'}
                  </button>
                </div>

                {scanResult.policyNotice && (
                  <p className="mt-2 text-[11px] leading-snug text-indigo-900">
                    {scanResult.policyNotice}
                  </p>
                )}
              </div>

              <ScoreRing
                score={scanResult.score}
                summary={scanResult.summary}
                confidence={scanResult.confidence}
                manualChecksCount={scanResult.manualChecksCount}
              />

              {scanResult.findings.length === 0 ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center text-xs text-emerald-800">
                  No pre-ticked dark patterns or risky policy clauses detected.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {scanResult.findings.map((finding) => (
                    <FindingCard key={finding.id} finding={finding} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-center">
              <p className="text-xs font-semibold text-slate-800">
                No scan yet
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                Click <strong>Scan this page</strong> on any website, or switch
                to <strong>Paste Terms text</strong> to check a policy directly.
              </p>
            </div>
          )
        ) : (
          <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
            <label
              htmlFor="terms-input"
              className="block text-xs font-semibold text-slate-800"
            >
              Paste Terms of Service, Refund, or Privacy Policy
            </label>
            <textarea
              id="terms-input"
              rows={7}
              value={pastedTerms}
              onChange={(e) => setPastedTerms(e.target.value)}
              placeholder="Paste Terms & Conditions, auto-renewal clauses, or privacy policy text here..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleMergePastedTerms}
              className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Analyze &amp; Merge with Current Results
            </button>
          </section>
        )}
      </main>

      {/* Footer Disclaimer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-2.5 text-center text-[10px] text-slate-500">
        Pre-audit readiness helper. Not legal advice or an official
        certification.
      </footer>
    </div>
  );
}

export default App;