import { useId, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  ChevronRight,
  PhoneCall,
  CalendarCheck2,
  ShieldCheck,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts';
import type {
  CallLanguage,
  CallRecord,
  DailyCallVolume,
  DatePresetKey,
  KpiMetric,
  MiraTab,
  VerificationOutcome,
} from '../types/mira';
import { interpretCommandQuery } from '../utils/miraLogic';
import { getKpiVisualMeta } from '../utils/v2DashboardLogic';
import { VerificationTraceStrip } from './VerificationTraceStrip';
import { VerifiedRateGauge } from './VerifiedRateGauge';
import { CallsByDayChart } from './CallsByDayChart';
import { RecentCallsTable } from './RecentCallsTable';

interface OverviewScreenProps {
  kpis: KpiMetric[];
  dailyVolume: DailyCallVolume[];
  languageStats: {
    urduPct: number;
    englishPct: number;
    gaugeRatePct: number;
    confirmedCount: number;
    attemptCount: number;
  };
  calls: CallRecord[];
  compareEnabled?: boolean;
  datePreset?: DatePresetKey;
  enhancedKpiCards?: boolean;
  onSelectCall: (callId: string) => void;
  onNavigateTab: (tab: MiraTab) => void;
  onOpenRecentCalls?: (filters?: {
    status?: 'all' | VerificationOutcome;
    language?: 'all' | CallLanguage;
  }) => void;
  showRecentCalls?: boolean;
  hideRecentCallsDuration?: boolean;
}

function getOverviewKpiIcon(kpiId: string) {
  switch (kpiId) {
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

interface ClassicEnhancedKpiCardProps {
  kpi: KpiMetric;
  datePreset: DatePresetKey;
  compareEnabled: boolean;
}

function ClassicEnhancedKpiCard({
  kpi,
  datePreset,
  compareEnabled,
}: ClassicEnhancedKpiCardProps) {
  const gradientId = useId().replace(/:/g, '');
  const meta = getKpiVisualMeta(kpi.id, datePreset);
  const KpiIcon = getOverviewKpiIcon(kpi.id);
  const ArrowIcon = kpi.deltaDirection === 'up' ? ArrowUpRight : ArrowDownRight;
  const chartData = meta.trendPoints.map((value, idx) => ({ idx, value }));

  const isPositive = kpi.deltaTone === 'positive';
  const isWarning = kpi.deltaTone === 'warning';
  const deltaClass = isPositive
    ? 'bg-[var(--mira-accent-tint)] text-[var(--mira-accent)] border border-[var(--mira-accent-soft-border)]'
    : isWarning
      ? 'bg-[var(--mira-warning-tint)] text-[var(--mira-warning)] border border-[var(--mira-warning-border)]/70'
      : 'bg-[var(--mira-danger-tint)] text-[var(--mira-danger)] border border-[var(--mira-danger-border)]/70';

  return (
    <div className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] hover:border-[var(--mira-border-strong)] shadow-[var(--mira-shadow-card)] hover:shadow-[var(--mira-shadow-card-hover)] hover:-translate-y-0.5 px-4 py-4 flex flex-col justify-between min-w-0 transition-all duration-200">
      {/* Header: Colored Icon Badge + v1 Label */}
      <div className="flex items-center gap-2 min-w-0 min-h-[34px]">
        <span
          className="w-7 h-7 rounded-[10px] border border-[var(--mira-border)] flex items-center justify-center shrink-0"
          style={{ backgroundColor: meta.softBg, color: meta.color }}
          aria-hidden="true"
        >
          <KpiIcon className="w-3.5 h-3.5" strokeWidth={1.85} />
        </span>
        <div className="text-[13px] font-medium text-[var(--mira-text-muted)] leading-tight">
          {kpi.label}
        </div>
      </div>

      {/* Middle Row: v1 Metric Value + Small Sparkline Analytics */}
      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="text-[32px] xl:text-[34px] font-normal tracking-[-0.03em] text-[var(--mira-text)] tabular-nums leading-none shrink-0">
          {kpi.value}
        </div>

        <div
          className="w-[74px] xl:w-[82px] h-[44px] shrink-0 -mr-0.5 -mb-0.5"
          aria-hidden="true"
        >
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

      {/* Bottom Row: v1 Delta Pill & Comparison Label */}
      <div className="mt-3 flex items-center gap-1.5 flex-wrap">
        {compareEnabled ? (
          <>
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[12px] font-medium tabular-nums ${deltaClass}`}
            >
              <ArrowIcon className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
              <span>{kpi.delta}</span>
            </span>
            <span className="text-[12px] text-[var(--mira-text-muted)] whitespace-nowrap">
              {kpi.comparisonLabel}
            </span>
          </>
        ) : (
          <span className="text-[12px] text-[var(--mira-text-muted)] whitespace-nowrap">
            Selected period only
          </span>
        )}
      </div>
    </div>
  );
}

export function OverviewScreen({
  kpis,
  dailyVolume,
  languageStats,
  calls,
  compareEnabled = true,
  datePreset = '7d',
  enhancedKpiCards = false,
  onSelectCall,
  onNavigateTab,
  onOpenRecentCalls,
  showRecentCalls = false,
  hideRecentCallsDuration = false,
}: OverviewScreenProps) {
  const [traceFilter, setTraceFilter] = useState<'all' | 'recovered' | 'failed'>('all');
  const [commandInput, setCommandInput] = useState('');
  const [commandReply, setCommandReply] = useState<string | null>(null);
  const [localStatusFilter, setLocalStatusFilter] = useState<'all' | VerificationOutcome>('all');
  const [localLanguageFilter, setLocalLanguageFilter] = useState<'all' | CallLanguage>('all');
  const [localSearchQuery, setLocalSearchQuery] = useState('');

  const traceCalls = calls.filter((c) => {
    if (traceFilter === 'all') return true;
    return c.verifiedStatus === traceFilter;
  });

  const handleCommandSubmit = (queryText?: string) => {
    const text = (queryText ?? commandInput).trim();
    const res = interpretCommandQuery(text, calls);
    setCommandReply(res.answer);
    if (res.targetCallId) {
      onSelectCall(res.targetCallId);
    } else if (res.targetTab === 'recent-calls' || res.applyStatusFilter || res.applyLanguageFilter) {
      onOpenRecentCalls?.({
        status: res.applyStatusFilter,
        language: res.applyLanguageFilter,
      });
    } else if (res.targetTab) {
      onNavigateTab(res.targetTab);
    }
  };

  return (
    <div className="space-y-4">
      {/* Row 1: 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          if (enhancedKpiCards) {
            return (
              <ClassicEnhancedKpiCard
                key={kpi.id}
                kpi={kpi}
                datePreset={datePreset}
                compareEnabled={compareEnabled}
              />
            );
          }

          const isPositive = kpi.deltaTone === 'positive';
          const isWarning = kpi.deltaTone === 'warning';
          const deltaClass = isPositive
            ? 'bg-[var(--mira-accent-tint)] text-[var(--mira-accent)] border border-[var(--mira-accent-soft-border)]'
            : isWarning
              ? 'bg-[var(--mira-warning-tint)] text-[var(--mira-warning)] border border-[var(--mira-warning-border)]/70'
              : 'bg-[var(--mira-danger-tint)] text-[var(--mira-danger)] border border-[var(--mira-danger-border)]/70';

          const iconBadgeClass = isPositive
            ? 'bg-[var(--mira-accent-tint)] text-[var(--mira-accent)] border-[var(--mira-accent-soft-border)]'
            : isWarning
              ? 'bg-[var(--mira-warning-tint)] text-[var(--mira-warning)] border-[var(--mira-warning-border)]/70'
              : 'bg-[var(--mira-danger-tint)] text-[var(--mira-danger)] border-[var(--mira-danger-border)]/70';

          const KpiIcon = getOverviewKpiIcon(kpi.id);
          const ArrowIcon =
            kpi.deltaDirection === 'up' ? ArrowUpRight : ArrowDownRight;

          return (
            <div
              key={kpi.id}
              className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] hover:border-[var(--mira-border-strong)] shadow-[var(--mira-shadow-card)] hover:shadow-[var(--mira-shadow-card-hover)] p-5 flex flex-col justify-between min-w-0 transition-all duration-150"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-[13px] font-medium text-[var(--mira-text-muted)] leading-snug">
                  {kpi.label}
                </div>
                <span
                  className={`w-7 h-7 rounded-[9px] border flex items-center justify-center shrink-0 ${iconBadgeClass}`}
                  aria-hidden="true"
                >
                  <KpiIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                </span>
              </div>
              <div className="mt-3 text-[34px] xl:text-[38px] font-normal tracking-[-0.03em] text-[var(--mira-text)] tabular-nums leading-none">
                {kpi.value}
              </div>
              <div className="mt-3.5 flex items-center gap-2 flex-wrap">
                {compareEnabled ? (
                  <>
                    <span
                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[12px] font-medium tabular-nums ${deltaClass}`}
                    >
                      <ArrowIcon className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
                      <span>{kpi.delta}</span>
                    </span>
                    <span className="text-[12px] text-[var(--mira-text-muted)] whitespace-nowrap">
                      {kpi.comparisonLabel}
                    </span>
                  </>
                ) : (
                  <span className="text-[12px] text-[var(--mira-text-muted)] whitespace-nowrap">
                    Selected period only
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 2: Hero Verification Trace OR Recent Calls in v1.2 (8 cols) + Gauge & Calls by Day (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {showRecentCalls ? (
          <div className="xl:col-span-8 min-w-0">
            <RecentCallsTable
              calls={calls}
              statusFilter={localStatusFilter}
              languageFilter={localLanguageFilter}
              searchQuery={localSearchQuery}
              onStatusFilterChange={setLocalStatusFilter}
              onLanguageFilterChange={setLocalLanguageFilter}
              onSearchQueryChange={setLocalSearchQuery}
              onSelectCall={onSelectCall}
              onOpenAllCalls={() => onNavigateTab('recent-calls')}
              hideDuration={hideRecentCallsDuration}
              compact
            />
          </div>
        ) : (
          /* Largest card: Verification Trace */
          <section
            className="xl:col-span-8 bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5 flex flex-col justify-between"
            aria-label="Verification Trace"
          >
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-[16px] font-medium text-[var(--mira-text)]">
                    Verification Trace
                  </h2>
                  <p className="text-[12px] text-[var(--mira-text-muted)] mt-0.5">
                    Confirmation speech is gated on a deterministic database check after Execute
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-[12px] bg-[var(--mira-surface-muted)] border border-[var(--mira-border)] self-start sm:self-auto">
                  {(
                    [
                      { id: 'all', label: 'Key traces' },
                      { id: 'recovered', label: 'Recovered' },
                      { id: 'failed', label: 'Failed' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTraceFilter(tab.id)}
                      className={`px-3 py-1.5 text-[12px] font-medium rounded-[9px] transition-colors whitespace-nowrap ${
                        traceFilter === tab.id
                          ? 'bg-[var(--mira-surface)] text-[var(--mira-text)] shadow-xs'
                          : 'text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Trace list */}
              <div className="divide-y divide-[var(--mira-border)]">
                {traceCalls.slice(0, 4).map((call) => {
                  const statusTextStyle =
                    call.verifiedStatus === 'verified'
                      ? 'text-[var(--mira-accent)]'
                      : call.verifiedStatus === 'recovered'
                        ? 'text-[var(--mira-warning)]'
                        : 'text-[var(--mira-danger)]';

                  const statusDotColor =
                    call.verifiedStatus === 'verified'
                      ? 'bg-[var(--mira-accent)]'
                      : call.verifiedStatus === 'recovered'
                        ? 'bg-[var(--mira-warning-fill)]'
                        : 'bg-[var(--mira-danger-fill)]';

                  return (
                    <div
                      key={call.id}
                      className="py-3.5 first:pt-1 last:pb-1 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <span className="font-mono-code text-[12px] font-medium text-[var(--mira-text-muted)] shrink-0">
                            {call.id}
                          </span>
                          <span className="text-[var(--mira-border-strong)]" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`text-[14px] font-medium text-[var(--mira-text)] ${
                              call.callerNameIsUrdu ? 'font-urdu leading-[2.0] py-0.5' : 'truncate'
                            }`}
                            dir={call.callerNameIsUrdu ? 'rtl' : 'ltr'}
                            title={call.callerName}
                          >
                            {call.callerName}
                          </span>
                          <span className="text-[12.5px] text-[var(--mira-text-muted)] hidden md:inline whitespace-nowrap">
                            · {call.intent}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap ${statusTextStyle}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusDotColor}`} aria-hidden="true" />
                            <span>{call.verifiedLabel}</span>
                          </span>
                          <span className="text-[var(--mira-border-strong)] text-[12px]" aria-hidden="true">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectCall(call.id)}
                            className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[var(--mira-text-muted)] hover:text-[var(--mira-accent)] transition-colors whitespace-nowrap"
                          >
                            <span>Inspect</span>
                            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>

                      <VerificationTraceStrip steps={call.steps} compact />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Stepper legend */}
            <div className="mt-4 pt-3.5 border-t border-[var(--mira-border)] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--mira-text-muted)]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-[var(--mira-accent-tint)] border border-[var(--mira-accent-soft-border)]"
                    aria-hidden="true"
                  />
                  <span>Verified</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full hatch-pending border border-[var(--mira-border-subtle)]"
                    aria-hidden="true"
                  />
                  <span>Pending</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-[var(--mira-warning-tint)] border border-[var(--mira-warning-border)]"
                    aria-hidden="true"
                  />
                  <span>Recovered</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-[var(--mira-danger-tint)] border border-[var(--mira-danger-border)]"
                    aria-hidden="true"
                  />
                  <span>Failed</span>
                </span>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenRecentCalls?.()}
                  className="text-[12px] font-medium text-[var(--mira-text-muted)] hover:text-[var(--mira-text)] transition-colors whitespace-nowrap"
                >
                  All calls →
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCall(calls[0].id)}
                  className="text-[12px] font-medium text-[var(--mira-accent)] hover:underline whitespace-nowrap"
                >
                  Inspect full call trace →
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Right column: Gauge + Calls by Day */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          <VerifiedRateGauge
            ratePct={languageStats.gaugeRatePct}
            confirmedCount={languageStats.confirmedCount}
            attemptCount={languageStats.attemptCount}
            urduPct={languageStats.urduPct}
            englishPct={languageStats.englishPct}
            onInspectAnalytics={() => onNavigateTab('analytics')}
          />
          <CallsByDayChart
            data={dailyVolume}
            onInspectDay={() => onOpenRecentCalls?.({ status: 'all' })}
          />
        </div>
      </div>

      {/* Row 3: AI Command Bar (Single allowed soft gradient/glass surface) */}
      <section
        className="mira-command-surface rounded-[20px] border border-[var(--mira-accent-soft-border)] p-4"
        aria-label="MIRA query bar"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--mira-accent)]">
            <Sparkles className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>Ask MIRA operations</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: '/failed', value: '/failed' },
              { label: 'Recovered bookings', value: 'recovered' },
              { label: 'Inspect CALL-8492', value: 'CALL-8492' },
              { label: 'Analytics breakdown', value: 'analytics' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setCommandInput(chip.value);
                  handleCommandSubmit(chip.value);
                }}
                className="px-2.5 py-1 rounded-full bg-[rgba(var(--mira-surface-rgb),0.88)] border border-[var(--mira-accent-soft-border)] text-[12px] text-[var(--mira-text)] hover:border-[var(--mira-accent)] transition-colors whitespace-nowrap"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCommandSubmit();
          }}
          className="mt-3 flex items-center gap-2 bg-[var(--mira-surface)] rounded-[12px] border border-[var(--mira-border)] px-3.5 py-2"
        >
          <input
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder="Ask about a call ID, Urdu bookings, failed verifications, or type /recovered..."
            aria-label="Ask MIRA operations"
            className="w-full text-[13px] text-[var(--mira-text)] placeholder-[var(--mira-text-muted)] bg-transparent focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--mira-accent)] hover:bg-[var(--mira-accent-hover)] text-[var(--mira-accent-fg)] text-[12px] font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <span>Run</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </form>

        {commandReply && (
          <p className="mt-2.5 text-[13px] text-[var(--mira-text)]" role="status">
            {commandReply}
          </p>
        )}
      </section>
    </div>
  );
}
