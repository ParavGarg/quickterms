interface ScoreRingProps {
  score: number;
  summary: string;
  confidence?: number;
  manualChecksCount?: number;
}

export function ScoreRing({
  score,
  summary,
  confidence = 100,
  manualChecksCount = 0,
}: ScoreRingProps) {
  const clampedScore = Math.max(0, Math.min(100, score));
  const clampedConfidence = Math.max(0, Math.min(100, confidence));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (clampedScore / 100) * circumference;

  const getScoreTheme = (value: number) => {
    if (value < 50) {
      return {
        stroke: '#DC2626',
        badge: 'border-[#FFB4AB] bg-[#93000A] text-[#FFDAD6]',
        dot: 'bg-[#FFB4AB]',
        label: 'High Risk',
      };
    }
    if (value < 80) {
      return {
        stroke: '#D97706',
        badge: 'border-[#FFB695] bg-[#A44100] text-[#FFD2BE]',
        dot: 'bg-[#FFB695]',
        label: 'Needs Attention',
      };
    }
    return {
      stroke: '#059669',
      badge: 'border-[#A7F3D0] bg-[#064E3B] text-[#ECFDF5]',
      dot: 'bg-[#A7F3D0]',
      label: 'Good Readiness',
    };
  };

  const theme = getScoreTheme(clampedScore);

  return (
    <article className="overflow-hidden rounded-xl border border-[#464555] bg-[#1B1B24] shadow-sm">
      <div className="flex items-center gap-4 p-4">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke="#2A2933"
              strokeWidth="6"
            />
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke={theme.stroke}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[22px] font-bold leading-none tabular-nums text-[#E4E1EE]">
              {clampedScore}
            </span>
            <span className="mt-1 text-[11px] font-semibold tabular-nums text-[#918FA1]">
              / 100
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${theme.badge}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
            <span>{theme.label}</span>
          </span>

          <p className="text-[13px] leading-[19px] text-[#C7C4D8]">
            {summary}
          </p>
        </div>
      </div>

      <footer className="flex items-center gap-1.5 border-t border-[#464555] bg-[#1F1F28] px-4 py-2 text-[12px] font-medium tabular-nums text-[#C7C4D8]">
        <svg
          className="h-3.5 w-3.5 shrink-0 text-[#C3C0FF]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4M12 8h.01" strokeLinecap="round" />
        </svg>
        <span>
          Confidence: {clampedConfidence}% &bull; {manualChecksCount}{' '}
          {manualChecksCount === 1 ? 'item needs' : 'items need'} manual check
        </span>
      </footer>
    </article>
  );
}