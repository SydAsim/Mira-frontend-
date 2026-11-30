import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import type { DailyEvalBarMetric, EvaluationRun } from '../types/mira';
import { calculateEvaluationAggregates } from '../utils/miraLogic';

interface EvaluationScreenProps {
  runs: EvaluationRun[];
  dailyEvalData: DailyEvalBarMetric[];
  onSelectCalendarDate?: (dateIso: string) => void;
}

interface DailyEvalTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailyEvalBarMetric }>;
}

function DailyEvalTooltip({ active, payload }: DailyEvalTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-[12px] border border-[var(--mira-border)] bg-[var(--mira-surface)] px-3.5 py-2.5 shadow-sm text-[12px]">
      <div className="font-medium text-[var(--mira-text)] mb-1.5">
        {item.dayLabel} ({item.callsCount} calls)
      </div>
      <div className="flex items-center justify-between gap-4 text-[var(--mira-danger-fill)] tabular-nums">
        <span>Native tool-calling false rate</span>
        <span className="font-medium">{item.baselineFalseRate.toFixed(1)}%</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[var(--mira-accent)] tabular-nums">
        <span>MIRA verified false rate</span>
        <span className="font-medium">{item.miraFalseRate.toFixed(1)}%</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[var(--mira-text)] tabular-nums mt-1 pt-1 border-t border-[var(--mira-border)]">
        <span>Verified bookings</span>
        <span className="font-medium">{item.verifiedBookings}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[var(--mira-warning)] tabular-nums">
        <span>MIRA auto-recoveries</span>
        <span className="font-medium">{item.recoveries}</span>
      </div>
    </div>
  );
}

interface EvalTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: EvaluationRun }>;
}

function EvalTooltip({ active, payload }: EvalTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const run = payload[0].payload;
  return (
    <div className="rounded-[12px] border border-[var(--mira-border)] bg-[var(--mira-surface)] px-3.5 py-2.5 shadow-sm text-[12px]">
      <div className="font-medium text-[var(--mira-text)] mb-1.5">
        {run.runLabel} ({run.callsPerSystem} calls each)
      </div>
      <div className="flex items-center justify-between gap-4 text-[var(--mira-danger-fill)] tabular-nums">
        <span>Native tool-calling false rate</span>
        <span className="font-medium">{run.baselineFalseRate.toFixed(1)}%</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[var(--mira-accent)] tabular-nums">
        <span>MIRA verified false rate</span>
        <span className="font-medium">{run.miraFalseRate.toFixed(1)}%</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[var(--mira-warning)] tabular-nums mt-1 pt-1 border-t border-[var(--mira-border)]">
        <span>MIRA auto-recoveries</span>
        <span className="font-medium">{run.miraRecoveries}</span>
      </div>
    </div>
  );
}

export function EvaluationScreen({
  runs,
  dailyEvalData,
  onSelectCalendarDate,
}: EvaluationScreenProps) {
  const agg = calculateEvaluationAggregates(runs);

  return (
    <div className="space-y-4">
      {/* Thesis Result Summary Banner */}
      <section className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="text-[18px] font-medium text-[var(--mira-text)]">
              Post-condition verification cuts false confirmations by{' '}
              <span className="text-[var(--mira-accent)] tabular-nums">{agg.relativeReductionPct}%</span>
            </h2>
            <p className="text-[14px] text-[var(--mira-text-muted)] mt-1.5 leading-relaxed">
              Across {agg.totalRuns} paired evaluation runs ({agg.totalCallsTested} bilingual
              Urdu and English clinic calls total), native tool-calling spoke a false booking
              confirmation in {agg.baselineAvgFalseRatePct}% of runs ({agg.totalBaselineFalseCount}{' '}
              cases) when concurrent slot locks or replica timeouts occurred. MIRA with
              deterministic Verify + Recover gating reduced false confirmations to{' '}
              {agg.miraAvgFalseRatePct}% ({agg.totalMiraFalseCount} cases) while automatically
              recovering {agg.totalMiraRecoveries} conflicting bookings.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="rounded-[14px] bg-[var(--mira-accent-tint)] px-4 py-3 text-right">
              <div className="text-[12px] text-[var(--mira-accent)]">MIRA verified</div>
              <div className="text-[24px] font-normal text-[var(--mira-accent)] tabular-nums leading-tight">
                {agg.miraAvgFalseRatePct}%
              </div>
              <div className="text-[11px] text-[var(--mira-accent)]">false-confirm rate</div>
            </div>
            <div className="rounded-[14px] hatch-danger border border-[var(--mira-danger-border)] px-4 py-3 text-right">
              <div className="text-[12px] text-[var(--mira-danger)]">Native baseline</div>
              <div className="text-[24px] font-normal text-[var(--mira-danger)] tabular-nums leading-tight">
                {agg.baselineAvgFalseRatePct}%
              </div>
              <div className="text-[11px] text-[var(--mira-danger)]">false-confirm rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5">
          <div className="text-[13px] text-[var(--mira-text-muted)]">Total evaluation runs</div>
          <div className="mt-2 text-[34px] font-normal text-[var(--mira-text)] tabular-nums leading-none">
            {agg.totalRuns}
          </div>
          <div className="mt-2.5 text-[12px] text-[var(--mira-text-muted)] tabular-nums">
            {agg.totalCallsTested} paired calls (300 per system)
          </div>
        </div>

        <div className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5">
          <div className="text-[13px] text-[var(--mira-text-muted)]">MIRA false confirmations</div>
          <div className="mt-2 text-[34px] font-normal text-[var(--mira-accent)] tabular-nums leading-none">
            {agg.totalMiraFalseCount}
          </div>
          <div className="mt-2.5 text-[12px] text-[var(--mira-accent)] tabular-nums">
            {agg.miraAvgFalseRatePct}% rate vs {agg.baselineAvgFalseRatePct}% baseline
          </div>
        </div>

        <div className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5">
          <div className="text-[13px] text-[var(--mira-text-muted)]">Autonomous recoveries</div>
          <div className="mt-2 text-[34px] font-normal text-[var(--mira-text)] tabular-nums leading-none">
            {agg.totalMiraRecoveries}
          </div>
          <div className="mt-2.5 text-[12px] text-[var(--mira-warning)]">
            Resolved before speaking confirmation
          </div>
        </div>

        <div className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5">
          <div className="text-[13px] text-[var(--mira-text-muted)]">Median verification overhead</div>
          <div className="mt-2 text-[34px] font-normal text-[var(--mira-text)] tabular-nums leading-none">
            +{agg.medianLatencyDeltaMs} ms
          </div>
          <div className="mt-2.5 text-[12px] text-[var(--mira-text-muted)]">
            Below perceptual conversational pause
          </div>
        </div>
      </div>

      {/* Per-Run Comparison Chart */}
      <section className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[16px] font-medium text-[var(--mira-text)]">
              False-confirmation rate per run (%)
            </h3>
            <p className="text-[12px] text-[var(--mira-text-muted)] mt-0.5">
              25 randomized bilingual clinic calls per system in each run (slot races, timeouts, and Urdu disambiguation)
            </p>
          </div>
          <div className="flex items-center gap-4 text-[12px] text-[var(--mira-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[3px] hatch-danger border border-[var(--mira-danger-border)]" />
              <span>Native tool-calling baseline</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[3px] bg-[var(--mira-accent)]" />
              <span>MIRA with verification</span>
            </span>
          </div>
        </div>

        <div className="h-[260px] w-full" data-testid="evaluation-comparison-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={runs} margin={{ top: 10, right: 8, left: -12, bottom: 0 }} barGap={4}>
              <defs>
                <pattern
                  id="evalBaselineHatch"
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="6" height="6" fill="var(--mira-danger-tint)" />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="var(--mira-danger-fill)" strokeWidth="2" strokeOpacity="0.65" />
                </pattern>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--mira-border)" strokeDasharray="3 3" />
              <XAxis
                dataKey="runLabel"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--mira-text-muted)', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--mira-text-muted)', fontSize: 12 }}
                unit="%"
                domain={[0, 20]}
              />
              <Tooltip content={<EvalTooltip />} cursor={{ fill: 'rgba(var(--mira-text-rgb), 0.04)' }} />
              <Bar
                dataKey="baselineFalseRate"
                name="Native tool-calling baseline"
                fill="url(#evalBaselineHatch)"
                stroke="var(--mira-danger-fill)"
                strokeOpacity={0.5}
                radius={[8, 8, 8, 8]}
                maxBarSize={24}
                isAnimationActive={false}
              />
              <Bar
                dataKey="miraFalseRate"
                name="MIRA with verification"
                fill="var(--mira-accent)"
                radius={[8, 8, 8, 8]}
                maxBarSize={24}
                minPointSize={4}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Daily Verification Evaluation per Day */}
      <section
        className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5"
        aria-label="Daily verification evaluation bars"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[16px] font-medium text-[var(--mira-text)]">
              Daily verification evaluation — false-confirmation rate per day (%)
            </h3>
            <p className="text-[12px] text-[var(--mira-text-muted)] mt-0.5">
              Week of {dailyEvalData[0]?.dateIso} to {dailyEvalData[dailyEvalData.length - 1]?.dateIso} · Click any day bar to open its timing slots in Calendar
            </p>
          </div>
          <div className="flex items-center gap-4 text-[12px] text-[var(--mira-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[3px] hatch-danger border border-[var(--mira-danger-border)]" />
              <span>Native tool-calling baseline</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[3px] bg-[var(--mira-accent)]" />
              <span>MIRA with verification</span>
            </span>
          </div>
        </div>

        <div className="h-[240px] w-full" data-testid="evaluation-daily-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={dailyEvalData}
              margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
              barGap={6}
            >
              <defs>
                <pattern
                  id="evalDailyHatch"
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="6" height="6" fill="var(--mira-danger-tint)" />
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="6"
                    stroke="var(--mira-danger-fill)"
                    strokeWidth="2"
                    strokeOpacity="0.65"
                  />
                </pattern>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--mira-border)" strokeDasharray="3 3" />
              <XAxis
                dataKey="dayLabel"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--mira-text-muted)', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--mira-text-muted)', fontSize: 12 }}
                unit="%"
                domain={[0, 20]}
              />
              <Tooltip
                content={<DailyEvalTooltip />}
                cursor={{ fill: 'rgba(var(--mira-text-rgb), 0.04)' }}
              />
              <Bar
                dataKey="baselineFalseRate"
                name="Native tool-calling baseline"
                fill="url(#evalDailyHatch)"
                stroke="var(--mira-danger-fill)"
                strokeOpacity={0.5}
                radius={[8, 8, 8, 8]}
                maxBarSize={26}
                isAnimationActive={false}
                className="cursor-pointer"
                onClick={(entry) => {
                  const payload = (
                    entry as unknown as { payload?: DailyEvalBarMetric }
                  )?.payload;
                  if (payload?.dateIso && onSelectCalendarDate) {
                    onSelectCalendarDate(payload.dateIso);
                  }
                }}
              />
              <Bar
                dataKey="miraFalseRate"
                name="MIRA with verification"
                fill="var(--mira-accent)"
                radius={[8, 8, 8, 8]}
                maxBarSize={26}
                minPointSize={4}
                isAnimationActive={false}
                className="cursor-pointer"
                onClick={(entry) => {
                  const payload = (
                    entry as unknown as { payload?: DailyEvalBarMetric }
                  )?.payload;
                  if (payload?.dateIso && onSelectCalendarDate) {
                    onSelectCalendarDate(payload.dateIso);
                  }
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Run breakdown table */}
      <section className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5">
        <h3 className="text-[15px] font-medium text-[var(--mira-text)] mb-3">
          Run-by-run benchmark log
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--mira-border)] text-[12px] font-medium text-[var(--mira-text-muted)]">
                <th className="py-2.5 px-3">Run</th>
                <th className="py-2.5 px-3">Calls / system</th>
                <th className="py-2.5 px-3">Baseline false confirms</th>
                <th className="py-2.5 px-3">MIRA false confirms</th>
                <th className="py-2.5 px-3">MIRA recoveries</th>
                <th className="py-2.5 px-3 text-right">Verify latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--mira-border)] text-[13px] tabular-nums">
              {runs.map((r) => (
                <tr key={r.runId} className="hover:bg-[var(--mira-shell)]">
                  <td className="py-2.5 px-3 font-medium text-[var(--mira-text)]">{r.runLabel}</td>
                  <td className="py-2.5 px-3 text-[var(--mira-text-muted)]">{r.callsPerSystem}</td>
                  <td className="py-2.5 px-3">
                    <span className="inline-flex items-center gap-1.5 text-[var(--mira-danger)]">
                      <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>
                        {r.baselineFalseCount} ({r.baselineFalseRate.toFixed(1)}%)
                      </span>
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="inline-flex items-center gap-1.5 text-[var(--mira-accent)] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>
                        {r.miraFalseCount} ({r.miraFalseRate.toFixed(1)}%)
                      </span>
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="inline-flex items-center gap-1 text-[var(--mira-warning)]">
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{r.miraRecoveries}</span>
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right text-[var(--mira-text-muted)]">
                    +{r.medianLatencyDeltaMs} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
