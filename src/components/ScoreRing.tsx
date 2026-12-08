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
        stroke: '#e11d48',
        text: 'text-rose-600',
        badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
        label: 'High Risk',
      };
    }
    if (value < 80) {
      return {
        stroke: '#d97706',
        text: 'text-amber-600',
        badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
        label: 'Needs Attention',
      };
    }
    return {
      stroke: '#059669',
      text: 'text-emerald-600',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      label: 'Good Readiness',
    };
  };

  const theme = getScoreTheme(clampedScore);

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
      <div className="flex items-center gap-3.5">
        <div className="relative h-20 w-20 shrink-0">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 84 84">
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="7"
            />
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke={theme.stroke}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-lg font-bold leading-none ${theme.text}`}>
              {clampedScore}
            </span>
            <span className="mt-0.5 text-[10px] font-medium text-slate-400">
              / 100
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-800">
              Readiness Score
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${theme.badgeBg}`}
            >
              {theme.label}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            {summary}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[11px]">
        <span className="font-semibold text-slate-700">
          Confidence: {clampedConfidence}%
        </span>
        <span className="text-slate-600">
          {manualChecksCount}{' '}
          {manualChecksCount === 1 ? 'item needs' : 'items need'} manual/backend
          verification
        </span>
      </div>
    </div>
  );
}