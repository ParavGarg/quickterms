import { useState } from 'react';
import type { Finding, Severity } from '../types/finding';

interface FindingCardProps {
  finding: Finding;
}

const severityStyles: Record<Severity, string> = {
  high: 'bg-rose-50 text-rose-700 border-rose-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  low: 'bg-sky-50 text-sky-700 border-sky-200',
};

export function FindingCard({ finding }: FindingCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const needsManualCheck = finding.source === 'text';

  const handleCopyFix = async () => {
    try {
      await navigator.clipboard.writeText(finding.afterText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${severityStyles[finding.severity]}`}
        >
          {finding.severity}
        </span>

        {needsManualCheck && (
          <span className="rounded-md border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700">
            Needs manual/backend check
          </span>
        )}
      </div>

      <h3 className="mt-2 text-xs font-semibold text-slate-900">
        {finding.title}
      </h3>

      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        <span className="font-medium text-slate-700">Why it matters: </span>
        {finding.reason}
      </p>

      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="mt-2.5 flex w-full items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-left text-[11px] font-medium text-indigo-600 hover:bg-indigo-50"
      >
        <span>{isExpanded ? 'Hide Before → After' : 'View Before → After'}</span>
        <span>{isExpanded ? '▲' : '▼'}</span>
      </button>

      {isExpanded && (
        <div className="mt-2 space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-2.5">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
              Before
            </span>
            <p className="mt-0.5 rounded border border-rose-100 bg-rose-50/70 p-2 text-[11px] leading-relaxed text-slate-700">
              {finding.beforeText}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                After (Suggested Fix)
              </span>
              <button
                type="button"
                onClick={handleCopyFix}
                className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600"
              >
                {copied ? 'Copied!' : 'Copy fix'}
              </button>
            </div>
            <p className="mt-1 rounded border border-emerald-100 bg-emerald-50/70 p-2 text-[11px] leading-relaxed text-slate-800">
              {finding.afterText}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}