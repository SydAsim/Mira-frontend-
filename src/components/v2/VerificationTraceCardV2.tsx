import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  MoreHorizontal,
  RotateCcw,
} from 'lucide-react';
import type { CallRecord, StepVisualState, TraceStepDetail } from '../../types/mira';
import { Card } from '../ui/card';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

export type TraceFilterTab = 'key' | 'recovered' | 'failed';

interface VerificationTraceCardV2Props {
  calls: CallRecord[];
  filterTab: TraceFilterTab;
  onFilterTabChange: (tab: TraceFilterTab) => void;
  onInspectCall: (callId: string) => void;
  onOpenRecentCalls: () => void;
  onOpenFullTrace: (callId: string) => void;
}

function getStepStyle(status: StepVisualState): {
  boxClass: string;
  iconType: 'check' | 'warn' | 'recover' | 'clock' | 'skip';
} {
  switch (status) {
    case 'verified':
      return {
        boxClass:
          'bg-[var(--v2-primary-soft)] backdrop-blur-md border border-[var(--v2-primary-border)] text-[var(--v2-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.68)]',
        iconType: 'check',
      };
    case 'recovered':
      return {
        boxClass:
          'bg-teal-500/14 dark:bg-teal-500/18 backdrop-blur-md border border-teal-600/24 dark:border-teal-400/35 text-[#0E5E41] dark:text-teal-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.68)]',
        iconType: 'check',
      };
    case 'failed':
      return {
        boxClass:
          'bg-amber-500/15 dark:bg-rose-500/20 backdrop-blur-md border border-amber-600/28 dark:border-rose-400/35 text-[#9C4321] dark:text-rose-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.62)]',
        iconType: 'warn',
      };
    case 'pending':
      return {
        boxClass:
          'mira-v2-hatch border border-white/60 dark:border-white/15 text-[#435466] dark:text-slate-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.58)]',
        iconType: 'clock',
      };
    default:
      return {
        boxClass:
          'bg-white/30 dark:bg-slate-800/45 backdrop-blur-md border border-white/55 dark:border-white/12 text-[#526375] dark:text-slate-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]',
        iconType: 'skip',
      };
  }
}

function StepBadgeIcon({ step }: { step: TraceStepDetail }) {
  const { iconType } = getStepStyle(step.status);
  if (iconType === 'check') {
    return <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />;
  }
  if (iconType === 'warn') {
    return <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />;
  }
  if (iconType === 'clock') {
    return <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />;
  }
  return <RotateCcw className="w-3.5 h-3.5 shrink-0 opacity-75" strokeWidth={1.75} />;
}

export function VerificationTraceCardV2({
  calls,
  filterTab,
  onFilterTabChange,
  onInspectCall,
  onOpenRecentCalls,
  onOpenFullTrace,
}: VerificationTraceCardV2Props) {
  const filteredCalls = calls
    .filter((c) => {
      if (filterTab === 'recovered') return c.verifiedStatus === 'recovered';
      if (filterTab === 'failed') return c.verifiedStatus === 'failed';
      return true;
    })
    .slice(0, 4);

  const primaryCallId = filteredCalls[0]?.id ?? calls[0]?.id ?? 'CALL-8492';

  return (
    <Card className="flex flex-col justify-between p-4 sm:p-5 rounded-[24px] h-full">
      <div>
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-[11px] bg-[var(--v2-primary-soft)] text-[var(--v2-primary)] flex items-center justify-center shrink-0 border border-white/60 dark:border-white/10"
              aria-hidden="true"
            >
              <Activity className="w-4 h-4" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15.5px] font-semibold tracking-tight text-[var(--v2-text)] leading-snug">
                Verification Trace
              </h2>
              <p className="text-[11.5px] text-[var(--v2-muted)] mt-0.5 leading-snug">
                Confirmation speech is gated on a deterministic database check after Execute
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <Tabs
              value={filterTab}
              onValueChange={(val) => onFilterTabChange(val as TraceFilterTab)}
            >
              <TabsList aria-label="Filter verification traces">
                <TabsTrigger value="key">Key traces</TabsTrigger>
                <TabsTrigger value="recovered">Recovered</TabsTrigger>
                <TabsTrigger value="failed">Failed</TabsTrigger>
              </TabsList>
            </Tabs>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Verification Trace options"
                  className="w-8 h-8 rounded-full flex items-center justify-center border border-[var(--v2-border)] bg-[var(--v2-surface-strong)] text-[var(--v2-muted)] hover:text-[var(--v2-text)] transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onInspectCall(primaryCallId)}>
                  Inspect latest trace
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onOpenRecentCalls}>
                  Open Recent Calls log
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Trace Rows */}
        {filteredCalls.length === 0 ? (
          <div className="rounded-2xl mira-v2-glass-subtle p-8 text-center">
            <p className="text-sm font-medium text-[var(--v2-text)]">
              No calls match this filter in the active Clinic Mode.
            </p>
            <p className="text-xs text-[var(--v2-muted)] mt-1">
              Switch filter tabs or toggle Bilingual Urdu & English reception in the sidebar.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredCalls.map((call) => {
              const statusBadgeClass =
                call.verifiedStatus === 'recovered'
                  ? 'bg-[var(--v2-primary-soft)] text-[var(--v2-primary)]'
                  : call.verifiedStatus === 'failed'
                    ? 'bg-[#FDECEF] text-[#B83B45] dark:bg-rose-500/18 dark:text-rose-300'
                    : 'bg-[var(--v2-primary-soft)] text-[var(--v2-primary)]';

              const dotColor =
                call.verifiedStatus === 'failed'
                  ? 'bg-[#DC626B]'
                  : 'bg-[var(--v2-primary)]';

              return (
                <div
                  key={call.id}
                  className="mira-glass-row rounded-[17px] px-3.5 py-2.5 hover:border-white/90 dark:hover:border-white/25 hover:shadow-[0_8px_22px_-6px_rgba(19,122,85,0.14)]"
                >
                  {/* Row Top Metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-[9px] bg-white/48 dark:bg-slate-800/60 backdrop-blur-md border border-white/70 dark:border-white/15 font-mono-code text-[11.5px] font-semibold text-[var(--v2-text)] tabular-nums shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]">
                        {call.id}
                      </span>

                      <span
                        dir={call.callerNameIsUrdu ? 'rtl' : 'ltr'}
                        className={`text-[14px] font-semibold text-[var(--v2-text)] ${
                          call.callerNameIsUrdu ? 'font-urdu text-[15px] leading-relaxed' : ''
                        }`}
                      >
                        {call.callerName}
                      </span>

                      <span className="text-[12px] text-[var(--v2-muted)] truncate">
                        · {call.intent}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium backdrop-blur-md border border-white/60 dark:border-white/15 ${statusBadgeClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
                        <span>{call.verifiedLabel}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => onInspectCall(call.id)}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-white/75 dark:border-white/18 bg-white/48 dark:bg-slate-800/65 backdrop-blur-md hover:mira-glass-interactive hover:text-[var(--v2-primary)] text-[11.5px] font-semibold text-[var(--v2-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200"
                      >
                        <span>Inspect</span>
                        <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                    </div>
                  </div>

                  {/* 6-Stage Pipeline */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {call.steps.map((step) => {
                      const style = getStepStyle(step.status);
                      return (
                        <div
                          key={step.stage}
                          title={`${step.stage}: ${step.summary}`}
                          className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-[10px] text-[12px] font-medium transition-colors ${style.boxClass}`}
                        >
                          <span className="truncate">{step.stage}</span>
                          <StepBadgeIcon step={step} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Legend & Links */}
      <div className="mt-3 pt-2.5 border-t border-[var(--v2-border)] flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-[var(--v2-muted)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[4px] bg-[var(--v2-primary)]" aria-hidden="true" />
            <span>Solid = Verified</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-[4px] border border-slate-400/70 mira-v2-hatch"
              aria-hidden="true"
            />
            <span>Hatch = Pending</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[4px] bg-[#D99535]" aria-hidden="true" />
            <span>Recovered</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[4px] bg-[#DC626B]" aria-hidden="true" />
            <span>Failed check</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onOpenRecentCalls}
            className="inline-flex items-center gap-1 font-medium text-[var(--v2-text)] hover:text-[var(--v2-primary)] transition-colors"
          >
            <span>All recent calls</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => onOpenFullTrace(primaryCallId)}
            className="inline-flex items-center gap-1 font-semibold text-[var(--v2-primary)] hover:underline"
          >
            <span>Inspect full call trace</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </Card>
  );
}
