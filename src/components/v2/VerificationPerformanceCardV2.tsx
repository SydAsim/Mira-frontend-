import { useId } from 'react';
import { BarChart2, MoreHorizontal } from 'lucide-react';
import { Card } from '../ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

interface VerificationPerformanceCardV2Props {
  variant?: 'v2' | 'v3';
  gaugeRatePct: number;
  confirmedCount: number;
  attemptCount: number;
  urduPct: number;
  englishPct: number;
  onOpenAnalytics: () => void;
}

export function VerificationPerformanceCardV2({
  variant = 'v2',
  gaugeRatePct,
  confirmedCount,
  attemptCount,
  urduPct,
  englishPct,
  onOpenAnalytics,
}: VerificationPerformanceCardV2Props) {
  const isV3 = variant === 'v3';
  const gradId = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(100, gaugeRatePct));
  // Semicircle path radius 76, center (100, 96) -> arc length = pi * 76 ≈ 238.76
  const radius = 76;
  const arcLength = Math.PI * radius;
  const dashOffset = arcLength * (1 - clamped / 100);

  return (
    <Card
      material="secondary"
      className="relative overflow-hidden p-5 rounded-[24px] flex flex-col justify-between hover:shadow-[var(--v2-glass-shadow-hover)]"
    >
      {/* Subtle internal glass reflection (v2 only) */}
      {!isV3 && (
        <div
          className="pointer-events-none absolute -right-10 top-6 w-44 h-44 rounded-full blur-2xl opacity-35 dark:opacity-18"
          style={{ backgroundColor: 'var(--v2-primary-light)' }}
          aria-hidden="true"
        />
      )}

      {/* Card Header */}
      <div className="flex items-center justify-between gap-2 relative z-10">
        <div className="flex items-center gap-2.5">
          <span
            className="w-8 h-8 rounded-[10px] bg-[var(--v2-primary-soft)] text-[var(--v2-primary)] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <BarChart2 className="w-4 h-4" strokeWidth={1.8} />
          </span>
          <h2 className="text-[15px] font-semibold tracking-tight text-[var(--v2-text)]">
            Verification Performance
          </h2>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Verification Performance options"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--v2-muted)] hover:bg-slate-900/5 dark:hover:bg-white/10 hover:text-[var(--v2-text)] transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onOpenAnalytics}>
              Open Analytics breakdown
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Semicircular Gauge */}
      <div className="relative z-10 my-2 flex flex-col items-center">
        <div className="relative w-[224px] h-[128px]">
          <svg viewBox="0 0 200 112" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id={gradId} x1="0%" y1="50%" x2="100%" y2="50%">
                {isV3 ? (
                  <>
                    <stop offset="0%" stopColor="var(--v2-primary)" />
                    <stop offset="100%" stopColor="var(--v2-primary)" />
                  </>
                ) : (
                  <>
                    <stop offset="0%" stopColor="var(--v2-primary)" />
                    <stop offset="58%" stopColor="var(--v2-primary-glow)" />
                    <stop offset="100%" stopColor="var(--v2-primary-light)" />
                  </>
                )}
              </linearGradient>
            </defs>
            {/* Background track */}
            <path
              d="M 24 96 A 76 76 0 0 1 176 96"
              fill="none"
              stroke="rgba(148, 163, 184, 0.2)"
              strokeWidth="15"
              strokeLinecap="round"
            />
            {/* Active progress */}
            <path
              d="M 24 96 A 76 76 0 0 1 176 96"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={arcLength}
              strokeDashoffset={dashOffset}
            />
          </svg>

          <div className="absolute inset-x-0 bottom-2 flex flex-col items-center text-center">
            <span className="text-[31px] font-bold tracking-[-0.03em] text-[var(--v2-text)] tabular-nums leading-none">
              {gaugeRatePct.toFixed(1)}%
            </span>
            <span className="text-[11.5px] text-[var(--v2-muted)] tabular-nums mt-1.5">
              {confirmedCount.toLocaleString('en-US')} of{' '}
              {attemptCount.toLocaleString('en-US')} checks passed
            </span>
          </div>
        </div>
      </div>

      {/* Language Split Progress Bar */}
      <div className="relative z-10 pt-2">
        <div className="flex items-center justify-end gap-4 text-[11.5px] font-medium text-[var(--v2-text)] mb-2 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--v2-primary)]" aria-hidden="true" />
            <span>Urdu {urduPct}%</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#3B82F6]" aria-hidden="true" />
            <span>English {englishPct}%</span>
          </span>
        </div>
        <div
          className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200/70 dark:bg-slate-800/80"
          role="img"
          aria-label={`Language split: Urdu ${urduPct} percent, English ${englishPct} percent`}
        >
          <div
            className="h-full bg-[var(--v2-primary)] transition-all duration-300"
            style={{ width: `${urduPct}%` }}
          />
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${englishPct}%`,
              background: isV3
                ? '#3B82F6'
                : 'linear-gradient(90deg, var(--v2-primary-light) 0%, #6FA8F4 100%)',
            }}
          />
        </div>
      </div>
    </Card>
  );
}
