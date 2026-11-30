import { CalendarDays, MoreHorizontal } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import type { DailyCallVolume } from '../../types/mira';
import { Card } from '../ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

interface CallsByDayCardV2Props {
  variant?: 'v2' | 'v3';
  dailyVolume: DailyCallVolume[];
  onOpenCalendar: () => void;
  onOpenAnalytics: () => void;
}

interface DayTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailyCallVolume }>;
}

function DayVolumeTooltip({ active, payload }: DayTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl mira-glass-floating px-3 py-2 text-xs">
      <div className="font-semibold text-[var(--v2-text)] mb-1">{item.day}</div>
      <div className="flex items-center justify-between gap-4 text-[var(--v2-text)] tabular-nums">
        <span className="text-[var(--v2-muted)]">Calls</span>
        <span className="font-semibold">{item.totalCalls}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[var(--v2-primary)] tabular-nums">
        <span>Verified</span>
        <span className="font-semibold">{item.verifiedBookings}</span>
      </div>
    </div>
  );
}

interface PeakLabelProps {
  x?: number;
  y?: number;
  width?: number;
  value?: number | string;
  index?: number;
  peakIndex: number;
}

function PeakPillLabel({
  x = 0,
  y = 0,
  width = 0,
  value,
  index,
  peakIndex,
}: PeakLabelProps) {
  if (index !== peakIndex || value === undefined) return null;
  const pillW = 30;
  const pillH = 20;
  const cx = x + width / 2;
  const py = Math.max(0, y - pillH - 6);
  return (
    <g>
      <rect
        x={cx - pillW / 2}
        y={py}
        width={pillW}
        height={pillH}
        rx={10}
        fill="var(--v2-primary)"
      />
      <text
        x={cx}
        y={py + 13.5}
        textAnchor="middle"
        fill="var(--v2-primary-fg)"
        fontSize={11}
        fontWeight={600}
      >
        {value}
      </text>
    </g>
  );
}

export function CallsByDayCardV2({
  variant = 'v2',
  dailyVolume,
  onOpenCalendar,
  onOpenAnalytics,
}: CallsByDayCardV2Props) {
  const isV3 = variant === 'v3';
  let peakIndex = 0;
  let peakDay = dailyVolume[0];
  dailyVolume.forEach((d, idx) => {
    if (d.isPeak || (peakDay && d.totalCalls > peakDay.totalCalls)) {
      peakIndex = idx;
      peakDay = d;
    }
  });

  return (
    <Card
      material="secondary"
      className="p-5 rounded-[24px] flex flex-col justify-between hover:shadow-[var(--v2-glass-shadow-hover)]"
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-[9px] bg-[var(--v2-primary-soft)] text-[var(--v2-primary)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.8} />
            </span>
            <h2 className="text-[15px] font-semibold tracking-tight text-[var(--v2-text)]">
              Calls by day
            </h2>
          </div>
          {peakDay && (
            <p className="text-[11.5px] text-[var(--v2-muted)] tabular-nums mt-1.5">
              Peak {peakDay.day}: {peakDay.totalCalls} calls · {peakDay.verifiedBookings} verified
            </p>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Calls by day options"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--v2-muted)] hover:bg-slate-900/5 dark:hover:bg-white/10 hover:text-[var(--v2-text)] transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onOpenCalendar}>
              Open Clinic Calendar
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onOpenAnalytics}>
              Open Full Analytics
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="h-[146px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={dailyVolume}
            margin={{ top: 28, right: 4, left: 4, bottom: 0 }}
            barCategoryGap="24%"
          >
            <defs>
              <linearGradient id="mira-v2-bar-soft" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--v2-primary-light)" stopOpacity={0.72} />
                <stop offset="100%" stopColor="var(--v2-primary-light)" stopOpacity={0.28} />
              </linearGradient>
              <linearGradient id="mira-v2-bar-weekend" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#CBD5E1" stopOpacity={0.55} />
                <stop offset="100%" stopColor="#E2E8F0" stopOpacity={0.32} />
              </linearGradient>
              <linearGradient id="mira-v2-bar-peak" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--v2-primary-glow)" />
                <stop offset="100%" stopColor="var(--v2-primary-hover)" />
              </linearGradient>
            </defs>

            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#718096', fontSize: 11, fontWeight: 500 }}
              dy={4}
            />
            <Tooltip
              cursor={{ fill: 'rgba(var(--v2-primary-rgb), 0.08)', radius: 8 }}
              content={<DayVolumeTooltip />}
            />
            <Bar
              dataKey="totalCalls"
              radius={[10, 10, 10, 10]}
              isAnimationActive={false}
            >
              {dailyVolume.map((entry, idx) => {
                const isPeak = idx === peakIndex;
                const fill = isV3
                  ? isPeak
                    ? 'var(--v2-primary)'
                    : entry.isWeekend
                      ? 'rgba(148, 163, 184, 0.48)'
                      : 'rgba(var(--v2-primary-rgb), 0.56)'
                  : isPeak
                    ? 'url(#mira-v2-bar-peak)'
                    : entry.isWeekend
                      ? 'url(#mira-v2-bar-weekend)'
                      : 'url(#mira-v2-bar-soft)';
                return <Cell key={entry.day} fill={fill} />;
              })}
              <LabelList
                dataKey="totalCalls"
                position="top"
                content={(props) => (
                  <PeakPillLabel
                    x={typeof props.x === 'number' ? props.x : undefined}
                    y={typeof props.y === 'number' ? props.y : undefined}
                    width={typeof props.width === 'number' ? props.width : undefined}
                    value={
                      typeof props.value === 'string' || typeof props.value === 'number'
                        ? props.value
                        : undefined
                    }
                    index={props.index}
                    peakIndex={peakIndex}
                  />
                )}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
