import { useId } from 'react';
import {
  PhoneCall,
  CalendarCheck2,
  ShieldCheck,
  RotateCcw,
  AlertTriangle,
  MoreHorizontal,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts';
import { motion } from 'framer-motion';
import type { DatePresetKey, KpiMetric } from '../../types/mira';
import { getKpiVisualMeta } from '../../utils/v2DashboardLogic';
import { Card } from '../ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

interface KpiSparklineCardProps {
  variant?: 'v2' | 'v3';
  metric: KpiMetric;
  preset: DatePresetKey;
  index: number;
  compareEnabled: boolean;
  onInspectMetric: (metricId: string) => void;
}

function getMetricIcon(metricId: string) {
  switch (metricId) {
    case 'calls-handled':
      return PhoneCall;
    case 'bookings-confirmed':
      return CalendarCheck2;
    case 'verified-rate':
      return ShieldCheck;
    case 'recoveries':
      return RotateCcw;
    default:
      return AlertTriangle;
  }
}

function getKpiTintClass(metricId: string): string {
  switch (metricId) {
    case 'calls-handled':
      return 'mira-kpi-tint-mint';
    case 'bookings-confirmed':
      return 'mira-kpi-tint-blue';
    case 'verified-rate':
      return 'mira-kpi-tint-emerald';
    case 'recoveries':
      return 'mira-kpi-tint-amber';
    default:
      return 'mira-kpi-tint-rose';
  }
}

function getShortMetricLabel(metric: KpiMetric): string {
  if (metric.id === 'verified-rate') return 'Verification Rate';
  if (metric.id === 'calls-handled') return 'Calls Handled';
  if (metric.id === 'bookings-confirmed') return 'Bookings Confirmed';
  if (metric.id === 'false-confirmations') return 'False Confirmations';
  return metric.label;
}

export function KpiSparklineCard({
  variant = 'v2',
  metric,
  preset,
  index,
  compareEnabled,
  onInspectMetric,
}: KpiSparklineCardProps) {
  const gradientId = useId().replace(/:/g, '');
  const meta = getKpiVisualMeta(metric.id, preset);
  const Icon = getMetricIcon(metric.id);
  const chartData = meta.trendPoints.map((value, idx) => ({ idx, value }));

  const badgeToneClass =
    metric.deltaTone === 'positive'
      ? 'bg-[#DDF4EA] text-[#137A55] dark:bg-emerald-500/18 dark:text-emerald-300'
      : metric.deltaTone === 'warning'
        ? 'bg-[#FCECD3] text-[#9A6518] dark:bg-amber-500/18 dark:text-amber-300'
        : 'bg-[#FBE4E7] text-[#B83B45] dark:bg-rose-500/18 dark:text-rose-300';

  const shortLabel = getShortMetricLabel(metric);
  const tintClass = getKpiTintClass(metric.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: index * 0.04, ease: 'easeOut' }}
    >
      <Card
        material="secondary"
        className={`group relative flex flex-col justify-between px-3.5 py-3.5 rounded-[20px] ${tintClass} hover:-translate-y-0.5 hover:shadow-[var(--v2-glass-shadow-hover)] transition-all duration-200 overflow-hidden min-h-[132px]`}
      >
        {/* Top Row: Icon + Label + Ellipsis Menu */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-7 h-7 rounded-[10px] flex items-center justify-center shrink-0 border ${
                variant === 'v3'
                  ? 'border-[var(--v2-border)]'
                  : 'border-white/60 dark:border-white/10'
              }`}
              style={{ backgroundColor: meta.softBg, color: meta.color }}
              aria-hidden="true"
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={1.85} />
            </span>
            <span className="text-[11.5px] font-medium text-[var(--v2-text)] leading-tight whitespace-nowrap truncate">
              {shortLabel}
            </span>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`${shortLabel} actions`}
                className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--v2-muted)] hover:bg-slate-900/5 dark:hover:bg-white/10 hover:text-[var(--v2-text)] transition-colors shrink-0"
              >
                <MoreHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onInspectMetric(metric.id)}>
                View matching calls
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onInspectMetric('analytics')}>
                Open Analytics breakdown
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Bottom Row: Big Metric Value + Delta Badge (Left) + Smooth Sparkline (Right) */}
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div className="min-w-0 z-10 shrink-0">
            <div className="text-[26px] xl:text-[28px] leading-none font-bold tracking-[-0.025em] text-[var(--v2-text)] tabular-nums">
              {metric.value}
            </div>
            <div className="mt-2 flex items-center gap-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${badgeToneClass}`}
              >
                {metric.deltaDirection === 'up' ? (
                  <ArrowUp className="w-2.5 h-2.5" strokeWidth={2.25} />
                ) : (
                  <ArrowDown className="w-2.5 h-2.5" strokeWidth={2.25} />
                )}
                <span>{metric.delta}</span>
              </span>
              {compareEnabled && (
                <span className="sr-only">{metric.comparisonLabel}</span>
              )}
            </div>
          </div>

          <div className="w-[82px] xl:w-[90px] h-[48px] shrink-0 -mr-0.5 -mb-0.5" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={meta.color} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={meta.color} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <YAxis hide domain={['dataMin - 0.5', 'dataMax + 0.3']} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={meta.color}
                  strokeWidth={2}
                  fill={`url(#${gradientId})`}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
