import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Globe,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  CallLanguage,
  CallRecord,
  ClinicTimeSlot,
  DailyCallVolume,
  KpiMetric,
  VerificationOutcome,
} from '../types/mira';
import { formatDuration } from '../utils/miraLogic';
import { computeAnalyticsSummary } from '../utils/v2DashboardLogic';

interface AnalyticsScreenProps {
  calls: CallRecord[];
  slots: ClinicTimeSlot[];
  kpis: KpiMetric[];
  dailyVolume: DailyCallVolume[];
  languageStats: {
    urduPct: number;
    englishPct: number;
    gaugeRatePct: number;
    confirmedCount: number;
    attemptCount: number;
  };
  rangeLabel: string;
  onInspectCall: (callId: string) => void;
  onOpenAllCalls?: (filters?: {
    status?: 'all' | VerificationOutcome;
    language?: 'all' | CallLanguage;
  }) => void;
  onExportCsv?: () => void;
  glass?: boolean;
}

type ChartMode = 'volume' | 'hourly';
type LanguageScope = 'all' | CallLanguage;

interface VolumeTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailyCallVolume }>;
}

function VolumeTooltip({ active, payload }: VolumeTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-[12px] border border-[var(--mira-border)] bg-[var(--mira-surface)] px-3 py-2 shadow-md text-[12px]">
      <div className="font-semibold text-[var(--mira-text)] mb-1">{item.day}</div>
      <div className="flex items-center justify-between gap-5 text-[var(--mira-text-muted)] tabular-nums">
        <span>Total calls</span>
        <span className="font-semibold text-[var(--mira-text)]">{item.totalCalls}</span>
      </div>
      <div className="flex items-center justify-between gap-5 text-[var(--mira-accent)] tabular-nums">
        <span>Bookings confirmed</span>
        <span className="font-semibold">{item.verifiedBookings}</span>
      </div>
      <div className="flex items-center justify-between gap-5 text-[var(--mira-text-muted)] tabular-nums">
        <span>Unbooked / callback</span>
        <span className="font-semibold text-[var(--mira-text)]">{item.pendingOrFailed}</span>
      </div>
    </div>
  );
}

interface HourlyTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: { hourLabel: string; booked: number; open: number } }>;
}

function HourlyTooltip({ active, payload }: HourlyTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-[12px] border border-[var(--mira-border)] bg-[var(--mira-surface)] px-3 py-2 shadow-md text-[12px]">
      <div className="font-semibold text-[var(--mira-text)] mb-1">{item.hourLabel}</div>
      <div className="flex items-center justify-between gap-5 text-[var(--mira-accent)] tabular-nums">
        <span>Booked slots</span>
        <span className="font-semibold">{item.booked}</span>
      </div>
      <div className="flex items-center justify-between gap-5 text-[var(--mira-text-muted)] tabular-nums">
        <span>Open slots</span>
        <span className="font-semibold text-[var(--mira-text)]">{item.open}</span>
      </div>
    </div>
  );
}

export function AnalyticsScreen({
  calls,
  slots,
  kpis,
  dailyVolume,
  languageStats,
  rangeLabel,
  onInspectCall,
  onOpenAllCalls,
  onExportCsv,
  glass = false,
}: AnalyticsScreenProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('volume');
  const [languageScope, setLanguageScope] = useState<LanguageScope>('all');

  const scopedCalls = useMemo(() => {
    if (languageScope === 'all') return calls;
    return calls.filter((c) => c.language === languageScope);
  }, [calls, languageScope]);

  const fullSummary = useMemo(
    () => computeAnalyticsSummary(calls, slots),
    [calls, slots]
  );

  const scopedSummary = useMemo(
    () => computeAnalyticsSummary(scopedCalls, slots),
    [scopedCalls, slots]
  );

  const totalSlots = slots.length;
  const bookedSlots = slots.filter((s) => s.status !== 'open').length;
  const openSlotsCount = Math.max(0, totalSlots - bookedSlots);
  const utilizationPct = totalSlots > 0 ? Math.round((bookedSlots / totalSlots) * 100) : 0;

  const callsHandledKpi = kpis.find((k) => k.id === 'calls-handled');
  const recoveriesKpi = kpis.find((k) => k.id === 'recoveries');
  const falseConfirmKpi = kpis.find((k) => k.id === 'false-confirmations');

  const surfaceClass = glass
    ? 'mira-glass-primary rounded-[24px] p-5'
    : 'bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5';

  const kpiCardClass = glass
    ? 'mira-glass-secondary rounded-[20px] p-4 flex flex-col justify-between'
    : 'bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-4 flex flex-col justify-between';

  return (
    <div className="space-y-4">
      {/* Top Row: 4 Operational Analytics KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <section className={kpiCardClass} aria-label="Booking verification rate">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[var(--mira-text-muted)]">
              Booking verification rate
            </span>
            <span
              className="w-7 h-7 rounded-[9px] bg-[var(--mira-accent-tint)] border border-[var(--mira-accent-soft-border)] text-[var(--mira-accent)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.85} />
            </span>
          </div>
          <div className="mt-2.5 text-[28px] font-semibold tracking-[-0.025em] text-[var(--mira-text)] tabular-nums leading-none">
            {languageStats.gaugeRatePct.toFixed(1)}%
          </div>
          <div className="mt-2 text-[12px] text-[var(--mira-text-muted)] tabular-nums">
            {languageStats.confirmedCount.toLocaleString('en-US')} of{' '}
            {languageStats.attemptCount.toLocaleString('en-US')} checks passed ·{' '}
            <span className="whitespace-nowrap">{rangeLabel}</span>
          </div>
        </section>

        <section className={kpiCardClass} aria-label="Average handle and check speed">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[var(--mira-text-muted)]">
              Avg call &amp; verify check
            </span>
            <span
              className="w-7 h-7 rounded-[9px] bg-[var(--mira-surface-muted)] border border-[var(--mira-border)] text-[var(--mira-text)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Clock className="w-3.5 h-3.5" strokeWidth={1.85} />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-[28px] font-semibold tracking-[-0.025em] text-[var(--mira-text)] tabular-nums leading-none">
              {formatDuration(fullSummary.avgDurationSec)}
            </span>
            <span className="text-[12.5px] font-medium text-[var(--mira-accent)] tabular-nums">
              {fullSummary.avgVerifyMs} ms DB check
            </span>
          </div>
          <div className="mt-2 text-[12px] text-[var(--mira-text-muted)] tabular-nums">
            {callsHandledKpi?.value ?? calls.length} calls handled · {fullSummary.firstPassRatePct}% first-pass
          </div>
        </section>

        <section className={kpiCardClass} aria-label="Clinic schedule utilization">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[var(--mira-text-muted)]">
              Clinic slot utilization
            </span>
            <span
              className="w-7 h-7 rounded-[9px] bg-sky-500/12 border border-sky-500/25 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Activity className="w-3.5 h-3.5" strokeWidth={1.85} />
            </span>
          </div>
          <div className="mt-2.5 text-[28px] font-semibold tracking-[-0.025em] text-[var(--mira-text)] tabular-nums leading-none">
            {utilizationPct}%
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full rounded-full bg-[var(--mira-surface-muted)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--mira-accent)] transition-all duration-300"
                style={{ width: `${utilizationPct}%` }}
              />
            </div>
            <div className="mt-1.5 text-[12px] text-[var(--mira-text-muted)] tabular-nums">
              {bookedSlots} booked · {openSlotsCount} open across clinic calendar
            </div>
          </div>
        </section>

        <section className={kpiCardClass} aria-label="Conflict auto-recoveries and escalations">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[var(--mira-text-muted)]">
              Conflict recoveries
            </span>
            <span
              className="w-7 h-7 rounded-[9px] bg-[var(--mira-warning-tint)] border border-[var(--mira-warning-border)] text-[var(--mira-warning)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.85} />
            </span>
          </div>
          <div className="mt-2.5 text-[28px] font-semibold tracking-[-0.025em] text-[var(--mira-text)] tabular-nums leading-none">
            {recoveriesKpi?.value ?? fullSummary.recoveredCount}
          </div>
          <div className="mt-2 text-[12px] text-[var(--mira-text-muted)] tabular-nums">
            {falseConfirmKpi?.value ?? fullSummary.failedCount} callback escalations · 0 unverified confirmations
          </div>
        </section>
      </div>

      {/* Row 2: Demand & Capacity Trend (7 cols) + Language & Visit Breakdown (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className={`${surfaceClass} xl:col-span-7 flex flex-col justify-between`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[var(--mira-text)]">
                {chartMode === 'volume'
                  ? `Call volume & confirmed bookings`
                  : `Hourly clinic slot load`}
              </h2>
              <p className="text-[12.5px] text-[var(--mira-text-muted)] mt-0.5">
                {chartMode === 'volume'
                  ? `Daily reception demand vs verified appointments (${rangeLabel})`
                  : `Booked vs open appointment slots from 8 AM to 4 PM`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                className="inline-flex items-center p-1 rounded-[12px] bg-[var(--mira-surface-muted)] border border-[var(--mira-border)]"
                role="tablist"
                aria-label="Analytics chart view"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMode === 'volume'}
                  onClick={() => setChartMode('volume')}
                  className={`px-2.5 py-1 text-[12px] font-semibold rounded-[8px] transition-colors whitespace-nowrap shrink-0 ${
                    chartMode === 'volume'
                      ? 'bg-[var(--mira-accent)] text-[var(--mira-accent-fg)]'
                      : 'text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                  }`}
                >
                  Call Trend
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMode === 'hourly'}
                  onClick={() => setChartMode('hourly')}
                  className={`px-2.5 py-1 text-[12px] font-semibold rounded-[8px] transition-colors whitespace-nowrap shrink-0 ${
                    chartMode === 'hourly'
                      ? 'bg-[var(--mira-accent)] text-[var(--mira-accent-fg)]'
                      : 'text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                  }`}
                >
                  Hourly Slots
                </button>
              </div>

              {onExportCsv && (
                <button
                  type="button"
                  onClick={onExportCsv}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[10px] border border-[var(--mira-border)] bg-[var(--mira-shell)] hover:bg-[var(--mira-surface-muted)] text-[12px] font-medium text-[var(--mira-text)] transition-colors whitespace-nowrap shrink-0"
                  aria-label="Export analytics report CSV"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Export CSV</span>
                </button>
              )}
            </div>
          </div>

          <div className="h-[250px] w-full" data-testid="analytics-primary-chart">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'volume' ? (
                <BarChart
                  data={dailyVolume}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  barCategoryGap="22%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.22)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#718096', fontSize: 11.5 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fill: '#718096', fontSize: 11.5 }}
                  />
                  <Tooltip content={<VolumeTooltip />} />
                  <Bar
                    dataKey="totalCalls"
                    name="Total calls"
                    fill="rgba(var(--mira-accent-rgb), 0.28)"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="verifiedBookings"
                    name="Verified bookings"
                    fill="var(--mira-accent)"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              ) : (
                <BarChart
                  data={fullSummary.hourlyLoad}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  barCategoryGap="22%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.22)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="hourLabel"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#718096', fontSize: 11.5 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fill: '#718096', fontSize: 11.5 }}
                  />
                  <Tooltip content={<HourlyTooltip />} />
                  <Bar
                    dataKey="booked"
                    name="Booked slots"
                    fill="var(--mira-accent)"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="open"
                    name="Open slots"
                    fill="rgba(var(--mira-accent-rgb), 0.25)"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-[var(--mira-border)] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--mira-text-muted)]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--mira-accent)]" aria-hidden="true" />
                <span>{chartMode === 'volume' ? 'Confirmed bookings' : 'Booked clinic slots'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-[3px]"
                  style={{ backgroundColor: 'rgba(var(--mira-accent-rgb), 0.28)' }}
                  aria-hidden="true"
                />
                <span>{chartMode === 'volume' ? 'Total incoming calls' : 'Open slots'}</span>
              </span>
            </div>
            <span className="tabular-nums">
              {chartMode === 'volume'
                ? `${rangeLabel} · ${dailyVolume.length} buckets`
                : `${totalSlots} scheduled slots`}
            </span>
          </div>
        </section>

        {/* Language & Visit Intent Breakdown */}
        <section className={`${surfaceClass} xl:col-span-5 flex flex-col justify-between gap-5`}>
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[var(--mira-accent)]" strokeWidth={1.8} aria-hidden="true" />
                <h2 className="text-[15.5px] font-semibold text-[var(--mira-text)]">
                  Language &amp; visit mix
                </h2>
              </div>
              <span className="text-[12px] text-[var(--mira-text-muted)] tabular-nums">
                {languageStats.urduPct}% Urdu / {languageStats.englishPct}% English
              </span>
            </div>

            <div className="divide-y divide-[var(--mira-border)]">
              {fullSummary.languageBreakdown.map((item) => (
                <button
                  key={item.language}
                  type="button"
                  onClick={() =>
                    onOpenAllCalls?.({ language: item.language })
                  }
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--mira-surface-muted)]/60 px-2 -mx-2 rounded-[10px] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--mira-text)]">
                      {item.language}
                    </div>
                    <div className="text-[11.5px] text-[var(--mira-text-muted)] tabular-nums">
                      {item.count} calls · avg {formatDuration(item.avgDurationSec)}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <div className="text-right">
                      <div className="text-[13px] font-semibold text-[var(--mira-text)]">
                        {item.sharePct}%
                      </div>
                      <div className="text-[11px] text-[var(--mira-accent)]">
                        {item.verifiedRatePct}% verified
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--mira-text-muted)]" strokeWidth={1.75} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--mira-border)]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[var(--mira-accent)]" strokeWidth={1.8} aria-hidden="true" />
                <h3 className="text-[13.5px] font-semibold text-[var(--mira-text)]">
                  Top caller intents
                </h3>
              </div>
              <span className="text-[12px] text-[var(--mira-text-muted)] tabular-nums">
                {calls.length} logged calls
              </span>
            </div>

            <div className="space-y-2.5">
              {fullSummary.intentCategories.map((cat) => (
                <div key={cat.label}>
                  <div className="flex items-center justify-between text-[12.5px] mb-1">
                    <span className="font-medium text-[var(--mira-text)] truncate pr-2">
                      {cat.label}
                    </span>
                    <span className="text-[var(--mira-text-muted)] tabular-nums shrink-0">
                      {cat.count} ({cat.sharePct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--mira-surface-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--mira-accent)] transition-all duration-300"
                      style={{ width: `${Math.max(8, cat.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: Doctor & Desk Table (7 cols) + Outcome & Callback Reasons (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className={`${surfaceClass} xl:col-span-7`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[var(--mira-text)]">
                Doctor &amp; desk performance
              </h2>
              <p className="text-[12.5px] text-[var(--mira-text-muted)] mt-0.5">
                Verification pass rate and open capacity by clinic desk
              </p>
            </div>

            {/* Live Language Scope Filter */}
            <div
              className="inline-flex items-center p-1 rounded-[12px] bg-[var(--mira-surface-muted)] border border-[var(--mira-border)] self-start sm:self-auto"
              role="group"
              aria-label="Filter doctor metrics by call language"
            >
              {(['all', 'Urdu', 'Bilingual', 'English'] as const).map((lang) => {
                const active = languageScope === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLanguageScope(lang)}
                    className={`px-2.5 py-1 text-[12px] font-semibold rounded-[8px] transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--mira-accent)] text-[var(--mira-accent-fg)]'
                        : 'text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                    }`}
                  >
                    {lang === 'all' ? 'All' : lang}
                  </button>
                );
              })}
            </div>
          </div>

          {scopedSummary.intentBreakdown.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-[13.5px] font-medium text-[var(--mira-text)]">
                No calls recorded for {languageScope} in the current view.
              </p>
              <button
                type="button"
                onClick={() => setLanguageScope('all')}
                className="mt-3 px-4 py-1.5 rounded-full bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] text-[12px] font-semibold"
              >
                Show all languages
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--mira-border)] text-[11px] font-semibold text-[var(--mira-text-muted)] uppercase tracking-[0.04em]">
                    <th className="py-2.5 pr-3">Doctor / Desk</th>
                    <th className="py-2.5 px-2.5 text-right">Calls</th>
                    <th className="py-2.5 px-2.5 text-right">Confirmed</th>
                    <th className="py-2.5 px-2.5 text-right">Recovered</th>
                    <th className="py-2.5 px-2.5 text-right">Callback</th>
                    <th className="py-2.5 px-2.5 text-right">Verify rate</th>
                    <th className="py-2.5 pl-2.5 text-right">Open slots</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--mira-border)] text-[13px]">
                  {scopedSummary.intentBreakdown.map((row) => (
                    <tr
                      key={row.specialty}
                      className="hover:bg-[var(--mira-surface-muted)]/50 transition-colors"
                    >
                      <td className="py-3 pr-3 font-medium text-[var(--mira-text)] whitespace-nowrap">
                        {row.specialty}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[var(--mira-text)]">
                        {row.total}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums font-medium text-[var(--mira-accent)]">
                        {row.verified}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[var(--mira-warning)] font-medium">
                        {row.recovered}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[var(--mira-danger)] font-medium">
                        {row.failed}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums font-semibold text-[var(--mira-text)]">
                        {row.verifyRatePct}%
                      </td>
                      <td className="py-3 pl-2.5 text-right tabular-nums text-[var(--mira-text-muted)]">
                        {row.openSlots}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Outcome & Callback Breakdown */}
        <section className={`${surfaceClass} xl:col-span-5 flex flex-col justify-between`}>
          <div>
            <h2 className="text-[15.5px] font-semibold text-[var(--mira-text)]">
              Call outcomes &amp; friction audit
            </h2>
            <p className="text-[12.5px] text-[var(--mira-text-muted)] mt-0.5 mb-3">
              Select any outcome row to inspect a matching call trace
            </p>

            <div className="divide-y divide-[var(--mira-border)]">
              {scopedSummary.outcomeReasons.map((item) => {
                const Icon =
                  item.id === 'verified'
                    ? CheckCircle2
                    : item.id === 'recovered'
                      ? RotateCcw
                      : item.id === 'cancelled'
                        ? XCircle
                        : AlertTriangle;

                const toneClass =
                  item.id === 'verified'
                    ? 'text-[var(--mira-accent)]'
                    : item.id === 'recovered'
                      ? 'text-[var(--mira-warning)]'
                      : item.id === 'cancelled'
                        ? 'text-sky-700 dark:text-sky-300'
                        : 'text-[var(--mira-danger)]';

                return (
                  <div
                    key={item.id}
                    className="py-3 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 mt-0.5 shrink-0 ${toneClass}`}
                        strokeWidth={1.85}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-[var(--mira-text)]">
                            {item.label}
                          </span>
                          <span className="text-[12px] text-[var(--mira-text-muted)] tabular-nums">
                            · {item.count} ({item.sharePct}%)
                          </span>
                        </div>
                        <p className="text-[12px] text-[var(--mira-text-muted)] mt-0.5 leading-snug">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {item.sampleCallId && (
                      <button
                        type="button"
                        onClick={() => onInspectCall(item.sampleCallId!)}
                        className="text-[12px] font-semibold text-[var(--mira-accent)] hover:underline whitespace-nowrap shrink-0 mt-0.5"
                      >
                        Inspect {item.sampleCallId} →
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {onOpenAllCalls && (
            <div className="pt-3 mt-2 border-t border-[var(--mira-border)] flex items-center justify-between text-[12px]">
              <span className="text-[var(--mira-text-muted)]">
                Need the full patient call log?
              </span>
              <button
                type="button"
                onClick={() =>
                  onOpenAllCalls({
                    language: languageScope,
                    status: 'all',
                  })
                }
                className="font-semibold text-[var(--mira-accent)] hover:underline whitespace-nowrap"
              >
                Open All calls ({calls.length}) →
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
