import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Database,
  Phone,
  RotateCcw,
  Stethoscope,
} from 'lucide-react';
import type { CallRecord } from '../../types/mira';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Separator } from '../ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../ui/sheet';

interface CallInspectSheetV2Props {
  call: CallRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenFullCallDetail: (callId: string) => void;
}

export function CallInspectSheetV2({
  call,
  open,
  onOpenChange,
  onOpenFullCallDetail,
}: CallInspectSheetV2Props) {
  if (!call) return null;

  const badgeVariant =
    call.verifiedStatus === 'failed'
      ? 'destructive'
      : call.verifiedStatus === 'recovered'
        ? 'warning'
        : 'success';

  const dbPassed =
    call.postCondition.recoveredCheck?.passed ?? call.postCondition.initialCheck.passed;
  const dbReason =
    call.postCondition.recoveredCheck?.reason ?? call.postCondition.initialCheck.reason;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-code text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[var(--v2-text)]">
              {call.id}
            </span>
            <Badge variant={badgeVariant}>{call.verifiedLabel}</Badge>
            <Badge variant="outline">{call.language}</Badge>
          </div>

          <SheetTitle className="mt-2 flex items-center gap-2">
            <span
              dir={call.callerNameIsUrdu ? 'rtl' : 'ltr'}
              className={call.callerNameIsUrdu ? 'font-urdu text-lg leading-relaxed' : ''}
            >
              {call.callerName}
            </span>
          </SheetTitle>

          <SheetDescription className="flex flex-wrap items-center gap-3 pt-0.5">
            <span className="inline-flex items-center gap-1">
              <Stethoscope className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{call.clinicDoctor}</span>
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{call.maskedPhone}</span>
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>
                {call.callDateLabel} · {call.timeLabel} ({call.durationLabel})
              </span>
            </span>
          </SheetDescription>
        </SheetHeader>

        {/* Outcome Summary */}
        <div className="rounded-2xl mira-v2-glass-subtle p-3.5 text-xs leading-relaxed text-[var(--v2-text)]">
          <div className="font-semibold text-[11px] uppercase tracking-wider text-[var(--v2-muted)] mb-1">
            Verification Outcome
          </div>
          {call.outcomeSummary}
          {call.slotAssigned && (
            <div className="mt-2 font-medium text-[var(--v2-primary)]">
              Slot: {call.slotAssigned}
            </div>
          )}
        </div>

        {/* 6-Stage Verification Breakdown */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--v2-muted)] mb-2">
            6-Stage Verification Pipeline
          </h3>
          <div className="space-y-2">
            {call.steps.map((step) => {
              const isOk = step.status === 'verified' || step.status === 'recovered';
              const isFail = step.status === 'failed';
              return (
                <div
                  key={step.stage}
                  className="mira-glass-row flex items-start gap-2.5 rounded-xl px-3 py-2"
                >
                  <span className="mt-0.5 shrink-0">
                    {isOk ? (
                      <CheckCircle2
                        className="w-4 h-4 text-[#168653] dark:text-emerald-400"
                        strokeWidth={1.8}
                      />
                    ) : isFail ? (
                      <AlertTriangle
                        className="w-4 h-4 text-[#DC626B]"
                        strokeWidth={1.8}
                      />
                    ) : step.status === 'pending' ? (
                      <Clock className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                    ) : (
                      <RotateCcw className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--v2-text)]">
                        {step.stage}
                      </span>
                      <span className="text-[11px] text-[var(--v2-muted)] tabular-nums">
                        {step.durationMs > 0 ? `${step.durationMs} ms` : '—'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--v2-muted)] mt-0.5 leading-snug">
                      {step.clinicNote ?? step.summary}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Post-Condition Database Check */}
        <div className="mira-glass-row rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--v2-text)]">
              <Database className="w-3.5 h-3.5 text-[var(--v2-primary)]" strokeWidth={1.75} />
              <span>Deterministic Post-Condition Check</span>
            </span>
            <Badge variant={dbPassed ? 'success' : 'destructive'}>
              {dbPassed ? '1 Row Confirmed' : 'Blocked / Escalated'}
            </Badge>
          </div>
          <p className="text-xs text-[var(--v2-muted)] leading-snug">{dbReason}</p>
          <pre className="rounded-xl bg-slate-900 text-slate-100 p-2.5 text-[11px] font-mono-code overflow-x-auto leading-relaxed">
            {call.postCondition.sql}
          </pre>
        </div>

        {/* Bilingual Transcript Preview */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--v2-muted)] mb-2">
            Transcript Preview ({call.transcript.length} turns)
          </h3>
          <div className="space-y-2">
            {call.transcript.slice(0, 3).map((turn) => (
              <div
                key={turn.id}
                className="mira-glass-row rounded-xl p-2.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[var(--v2-muted)] mb-1">
                  <span className="font-semibold text-[var(--v2-text)]">
                    {turn.speaker === 'mira' ? 'MIRA' : 'Caller'}
                  </span>
                  <span className="tabular-nums">{turn.timeLabel}</span>
                </div>
                <p
                  dir={turn.language === 'ur' ? 'rtl' : 'ltr'}
                  className={`text-xs text-[var(--v2-text)] ${
                    turn.language === 'ur' ? 'font-urdu text-sm leading-relaxed' : 'leading-relaxed'
                  }`}
                >
                  {turn.text}
                </p>
                {turn.translationEn && (
                  <p className="text-[11px] text-[var(--v2-muted)] mt-1">
                    {turn.translationEn}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <Separator />

        <div className="flex items-center justify-between gap-3 pt-1">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false);
              onOpenFullCallDetail(call.id);
            }}
          >
            <span>Open full Call Detail</span>
            <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
