import {
  Activity,
  CheckCircle2,
  Clock,
  Globe,
  ShieldCheck,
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
import type { CallRecord, ClinicTimeSlot } from '../../types/mira';
import { computeAnalyticsSummary } from '../../utils/v2DashboardLogic';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Progress } from '../ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';

interface AnalyticsScreenV2Props {
  calls: CallRecord[];
  slots: ClinicTimeSlot[];
  urduPct: number;
  englishPct: number;
  onInspectCall: (callId: string) => void;
}

export function AnalyticsScreenV2({
  calls,
  slots,
  urduPct,
  englishPct,
  onInspectCall,
}: AnalyticsScreenV2Props) {
  const summary = computeAnalyticsSummary(calls, slots);
  const totalSlots = slots.length;
  const bookedSlots = slots.filter((s) => s.status !== 'open').length;
  const utilizationPct = totalSlots > 0 ? Math.round((bookedSlots / totalSlots) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Top 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card material="secondary" className="p-4 mira-kpi-tint-mint">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--v2-muted)]">
              Median Verify Gate Latency
            </span>
            <Clock className="w-4 h-4 text-[var(--v2-primary)]" strokeWidth={1.75} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--v2-text)]">
            {summary.avgVerifyMs} ms
          </div>
          <div className="mt-1 text-xs text-[var(--v2-muted)]">
            Post-condition primary DB query
          </div>
        </Card>

        <Card material="secondary" className="p-4 mira-kpi-tint-blue">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--v2-muted)]">
              Schedule Utilization
            </span>
            <Activity className="w-4 h-4 text-[#4F8CF6]" strokeWidth={1.75} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--v2-text)]">
            {utilizationPct}%
          </div>
          <Progress value={utilizationPct} className="mt-2.5 h-1.5" />
        </Card>

        <Card material="secondary" className="p-4 mira-kpi-tint-emerald">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--v2-muted)]">
              Urdu & Bilingual Share
            </span>
            <Globe className="w-4 h-4 text-[var(--v2-primary)]" strokeWidth={1.75} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--v2-text)]">
            {urduPct}% / {englishPct}%
          </div>
          <div className="mt-1 text-xs text-[var(--v2-muted)] tabular-nums">
            {summary.urduCount} Urdu · {summary.bilingualCount} Bilingual · {summary.englishCount} English
          </div>
        </Card>

        <Card material="secondary" className="p-4 mira-kpi-tint-amber">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--v2-muted)]">
              Conflict Auto-Recovery
            </span>
            <ShieldCheck className="w-4 h-4 text-[#168653]" strokeWidth={1.75} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--v2-text)]">
            {calls.filter((c) => c.verifiedStatus === 'recovered').length} /{' '}
            {calls.length}
          </div>
          <div className="mt-1 text-xs text-[var(--v2-muted)]">
            Zero silent double-bookings spoken
          </div>
        </Card>
      </div>

      {/* Charts + Doctor Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card className="xl:col-span-7">
          <CardHeader>
            <CardTitle className="text-[15px]">Hourly Clinic Slot Load</CardTitle>
            <CardDescription>
              Booked appointments vs open capacity across Shifa Outpatient Clinic hours
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.hourlyLoad} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis
                    dataKey="hourLabel"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#718096', fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fill: '#718096', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid rgba(148,163,184,0.25)',
                      backgroundColor: 'rgba(255,255,255,0.92)',
                      color: '#17232C',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="booked"
                    name="Booked slots"
                    fill="#137A55"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="open"
                    name="Open slots"
                    fill="#A7DFC8"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle className="text-[15px]">Verification by Doctor & Desk</CardTitle>
            <CardDescription>
              Verification accuracy across outpatient specialties
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Doctor / Desk</TableHead>
                  <TableHead className="text-right">Calls</TableHead>
                  <TableHead className="text-right">Verified</TableHead>
                  <TableHead className="text-right">Recovered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.intentBreakdown.map((row) => (
                  <TableRow key={row.specialty}>
                    <TableCell className="font-medium">{row.specialty}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.total}</TableCell>
                    <TableCell className="text-right tabular-nums text-[#168653] dark:text-emerald-400">
                      {row.verified}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.recovered > 0 ? (
                        <Badge variant="warning">{row.recovered}</Badge>
                      ) : (
                        <span className="text-[var(--v2-muted)]">0</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Recent Trace Quick Audit */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">Verification Gate Audit</CardTitle>
          <CardDescription>
            Click any call trace to inspect its deterministic post-condition SQL result
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {calls.slice(0, 6).map((call) => (
              <button
                key={call.id}
                type="button"
                onClick={() => onInspectCall(call.id)}
                className="mira-glass-row text-left rounded-2xl p-3.5 hover:border-white/90"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono-code text-xs font-semibold text-[var(--v2-text)]">
                    {call.id}
                  </span>
                  <Badge
                    variant={
                      call.verifiedStatus === 'failed'
                        ? 'destructive'
                        : call.verifiedStatus === 'recovered'
                          ? 'warning'
                          : 'success'
                    }
                  >
                    <CheckCircle2 className="w-3 h-3" strokeWidth={2} />
                    <span>{call.verifiedLabel}</span>
                  </Badge>
                </div>
                <div
                  dir={call.callerNameIsUrdu ? 'rtl' : 'ltr'}
                  className={`text-sm font-semibold text-[var(--v2-text)] truncate ${
                    call.callerNameIsUrdu ? 'font-urdu leading-relaxed' : ''
                  }`}
                >
                  {call.callerName}
                </div>
                <div className="text-xs text-[var(--v2-muted)] mt-1 flex items-center justify-between">
                  <span>{call.clinicDoctor}</span>
                  <span className="tabular-nums">{call.postCondition.latencyMs} ms check</span>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
