import type { Finding, Severity } from '../types/finding';

interface FindingCardProps {
  finding: Finding;
}

const SEVERITY_STYLES: Record<
  Severity,
  { badge: string; dot: string; label: string }
> = {
  high: {
    badge: 'border-[#FFB4AB] bg-[#93000A] text-[#FFDAD6]',
    dot: 'bg-[#FFB4AB]',
    label: 'HIGH',
  },
  medium: {
    badge: 'border-[#FFB695] bg-[#A44100] text-[#FFD2BE]',
    dot: 'bg-[#FFB695]',
    label: 'MEDIUM',
  },
  low: {
    badge: 'border-[#A7F3D0] bg-[#064E3B] text-[#ECFDF5]',
    dot: 'bg-[#A7F3D0]',
    label: 'LOW',
  },
};

export function FindingCard({ finding }: FindingCardProps) {
  const style = SEVERITY_STYLES[finding.severity];
  const isHigh = finding.severity === 'high';

  const detailsBody = (
    <div className="flex flex-col gap-3">
      {/* Evidence Snippet */}
      <div className="rounded-md border border-[#464555] bg-[#0E0D16] px-3 py-2">
        <p className="break-words font-mono text-[11px] leading-[16px] text-[#E4E1EE]">
          {finding.evidence}
        </p>
      </div>

      {/* Plain-English Reason */}
      <p className="text-[13px] leading-[19px] text-[#C7C4D8]">
        {finding.reason}
      </p>

      {/* Before vs After Fix Preview */}
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1 rounded-md border border-[#DC2626] bg-[#1F1F28] p-2">
          <span className="text-[11px] font-semibold text-[#FFB4AB]">
            Before
          </span>
          <p className="break-words text-[12px] leading-[17px] text-[#E4E1EE]">
            {finding.beforeText}
          </p>
        </div>

        <div className="flex flex-col gap-1 rounded-md border border-[#059669] bg-[#1F1F28] p-2">
          <span className="text-[11px] font-semibold text-[#A7F3D0]">
            After
          </span>
          <p className="break-words text-[12px] leading-[17px] text-[#E4E1EE]">
            {finding.afterText}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-[#464555] bg-[#1B1B24] p-4 shadow-sm">
      <header className="flex flex-col items-start gap-1.5">
        <span
          role="status"
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${style.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
          <span>{style.label}</span>
        </span>

        <h3 className="text-[14px] font-semibold leading-[20px] text-[#E4E1EE]">
          {finding.title}
        </h3>
      </header>

      {isHigh ? (
        detailsBody
      ) : (
        <details className="group rounded-lg border border-[#464555] bg-[#1F1F28]">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-[12px] font-medium text-[#E4E1EE] transition-colors hover:bg-[#2A2933]">
            <span>View evidence &amp; fix details</span>
            <svg
              className="h-4 w-4 text-[#C7C4D8] transition-transform duration-150 group-open:rotate-180"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="border-t border-[#464555] p-3">{detailsBody}</div>
        </details>
      )}
    </article>
  );
}