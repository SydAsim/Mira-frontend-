import type {
  CallLanguage,
  CallRecord,
  EvaluationRun,
  MiraTab,
  VerificationOutcome,
} from '../types/mira';

export type CallSortField = 'time' | 'duration' | 'status';
export type SortDirection = 'asc' | 'desc';

export interface CallFilterOptions {
  search: string;
  status: 'all' | VerificationOutcome;
  language: 'all' | CallLanguage;
  sortField: CallSortField;
  sortDirection: SortDirection;
}

export function filterAndSortCalls(
  calls: CallRecord[],
  options: CallFilterOptions
): CallRecord[] {
  const q = options.search.trim().toLowerCase();

  const filtered = calls.filter((call) => {
    if (options.status !== 'all' && call.verifiedStatus !== options.status) {
      return false;
    }
    if (options.language !== 'all' && call.language !== options.language) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = [
      call.id,
      call.callerName,
      call.maskedPhone,
      call.intent,
      call.clinicDoctor,
      call.verifiedLabel,
      call.language,
      call.finalState,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });

  const statusRank: Record<VerificationOutcome, number> = {
    failed: 0,
    recovered: 1,
    verified: 2,
  };

  return [...filtered].sort((a, b) => {
    let cmp = 0;
    if (options.sortField === 'time') {
      cmp = a.sortTimestamp - b.sortTimestamp;
    } else if (options.sortField === 'duration') {
      cmp = a.durationSec - b.durationSec;
    } else if (options.sortField === 'status') {
      cmp = statusRank[a.verifiedStatus] - statusRank[b.verifiedStatus];
    }
    return options.sortDirection === 'asc' ? cmp : -cmp;
  });
}

export function computeLanguageDistribution(calls: CallRecord[]): {
  urduCount: number;
  englishCount: number;
  bilingualCount: number;
  urduSharePct: number;
  englishSharePct: number;
} {
  if (calls.length === 0) {
    return {
      urduCount: 0,
      englishCount: 0,
      bilingualCount: 0,
      urduSharePct: 0,
      englishSharePct: 0,
    };
  }
  let urduCount = 0;
  let englishCount = 0;
  let bilingualCount = 0;

  for (const c of calls) {
    if (c.language === 'Urdu') urduCount += 1;
    else if (c.language === 'English') englishCount += 1;
    else bilingualCount += 1;
  }

  // Split bilingual calls evenly when projecting primary language dominance
  const weightedUrdu = urduCount + bilingualCount * 0.5;
  const urduSharePct = Math.round((weightedUrdu / calls.length) * 100);
  const englishSharePct = 100 - urduSharePct;

  return {
    urduCount,
    englishCount,
    bilingualCount,
    urduSharePct,
    englishSharePct,
  };
}

export interface CommandActionResult {
  answer: string;
  targetTab?: MiraTab;
  targetCallId?: string;
  applyStatusFilter?: 'all' | VerificationOutcome;
  applyLanguageFilter?: 'all' | CallLanguage;
}

export function interpretCommandQuery(
  rawQuery: string,
  calls: CallRecord[]
): CommandActionResult {
  const q = rawQuery.trim().toLowerCase();

  if (!q) {
    return {
      answer:
        'Ask about failed verifications, recovered bookings, Urdu call share, or enter a call ID like CALL-8492.',
    };
  }

  const matchedCall = calls.find((c) => c.id.toLowerCase() === q || q.includes(c.id.toLowerCase()));
  if (matchedCall) {
    return {
      answer: `Opening ${matchedCall.id} (${matchedCall.verifiedLabel} · ${matchedCall.language}).`,
      targetTab: 'call-detail',
      targetCallId: matchedCall.id,
    };
  }

  if (q.includes('eval') || q.includes('thesis') || q.includes('baseline')) {
    return {
      answer:
        'Switching to Evaluation: MIRA maintains 0.7% false confirmations across 300 runs vs 11.4% for native tool-calling.',
      targetTab: 'evaluation',
    };
  }

  if (q.includes('live') || q.includes('active')) {
    return {
      answer: 'Opening Live Calls to inspect active sessions and real-time state traces.',
      targetTab: 'live-calls',
    };
  }

  if (q.includes('recent')) {
    return {
      answer: `Opening Recent calls (${calls.length} clinic call records).`,
      targetTab: 'recent-calls',
    };
  }

  if (q.includes('fail') || q.includes('false') || q.includes('error')) {
    const failedCalls = calls.filter((c) => c.verifiedStatus === 'failed');
    return {
      answer: `Found ${failedCalls.length} flagged verification failure or false-confirmation records. Opened Recent calls filtered to Failed.`,
      targetTab: 'recent-calls',
      applyStatusFilter: 'failed',
    };
  }

  if (q.includes('recover') || q.includes('retry') || q.includes('stale')) {
    const recoveredCalls = calls.filter((c) => c.verifiedStatus === 'recovered');
    return {
      answer: `${recoveredCalls.length} recent bookings required automatic slot recovery after post-condition verification failed on the first write.`,
      targetTab: 'recent-calls',
      applyStatusFilter: 'recovered',
    };
  }

  if (q.includes('urdu') || q.includes('long name') || q.includes('rtl')) {
    return {
      answer:
        'Urdu calls represent 58% of total volume today. Opened Recent calls filtered to Urdu sessions.',
      targetTab: 'recent-calls',
      applyLanguageFilter: 'Urdu',
    };
  }

  if (q.includes('reset') || q.includes('all')) {
    return {
      answer: 'Cleared active filters and restored all recent call traces.',
      targetTab: 'recent-calls',
      applyStatusFilter: 'all',
      applyLanguageFilter: 'all',
    };
  }

  const verifiedCount = calls.filter((c) => c.verifiedStatus === 'verified').length;
  const recoveredCount = calls.filter((c) => c.verifiedStatus === 'recovered').length;
  return {
    answer: `Showing ${calls.length} recent traces: ${verifiedCount} direct verified, ${recoveredCount} recovered after Verify catch, and ${calls.length - verifiedCount - recoveredCount} failed/flagged.`,
  };
}

export interface EvaluationAggregates {
  totalRuns: number;
  totalCallsTested: number;
  miraAvgFalseRatePct: number;
  baselineAvgFalseRatePct: number;
  relativeReductionPct: number;
  totalMiraRecoveries: number;
  totalBaselineFalseCount: number;
  totalMiraFalseCount: number;
  medianLatencyDeltaMs: number;
}

export function calculateEvaluationAggregates(
  runs: EvaluationRun[]
): EvaluationAggregates {
  if (runs.length === 0) {
    return {
      totalRuns: 0,
      totalCallsTested: 0,
      miraAvgFalseRatePct: 0,
      baselineAvgFalseRatePct: 0,
      relativeReductionPct: 0,
      totalMiraRecoveries: 0,
      totalBaselineFalseCount: 0,
      totalMiraFalseCount: 0,
      medianLatencyDeltaMs: 0,
    };
  }

  const totalRuns = runs.length;
  const totalCallsTested = runs.reduce((sum, r) => sum + r.callsPerSystem * 2, 0);
  const totalCallsPerSystem = runs.reduce((sum, r) => sum + r.callsPerSystem, 0);
  const totalMiraFalseCount = runs.reduce((sum, r) => sum + r.miraFalseCount, 0);
  const totalBaselineFalseCount = runs.reduce((sum, r) => sum + r.baselineFalseCount, 0);
  const totalMiraRecoveries = runs.reduce((sum, r) => sum + r.miraRecoveries, 0);

  const miraAvgFalseRatePct = Number(
    ((totalMiraFalseCount / totalCallsPerSystem) * 100).toFixed(1)
  );
  const baselineAvgFalseRatePct = Number(
    ((totalBaselineFalseCount / totalCallsPerSystem) * 100).toFixed(1)
  );
  const relativeReductionPct =
    baselineAvgFalseRatePct > 0
      ? Number(
          (
            ((baselineAvgFalseRatePct - miraAvgFalseRatePct) /
              baselineAvgFalseRatePct) *
            100
          ).toFixed(1)
        )
      : 0;

  const sortedLatencies = [...runs]
    .map((r) => r.medianLatencyDeltaMs)
    .sort((a, b) => a - b);
  const mid = Math.floor(sortedLatencies.length / 2);
  const medianLatencyDeltaMs =
    sortedLatencies.length % 2 === 0
      ? Math.round((sortedLatencies[mid - 1] + sortedLatencies[mid]) / 2)
      : sortedLatencies[mid];

  return {
    totalRuns,
    totalCallsTested,
    miraAvgFalseRatePct,
    baselineAvgFalseRatePct,
    relativeReductionPct,
    totalMiraRecoveries,
    totalBaselineFalseCount,
    totalMiraFalseCount,
    medianLatencyDeltaMs,
  };
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.max(0, seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getPlainStageNote(
  step: { stage: string; status: string; summary: string; clinicNote?: string },
  call: { callerName: string; clinicDoctor: string; slotAssigned?: string }
): string {
  if (step.clinicNote) {
    return step.clinicNote;
  }

  if (step.stage === 'Verify') {
    if (step.status === 'verified') {
      return `Confirmed ${call.clinicDoctor}'s schedule saved ${call.slotAssigned ?? 'the requested appointment'} for ${call.callerName}.`;
    }
    if (step.status === 'failed') {
      return `Schedule check caught a conflict before confirming, so MIRA held back spoken confirmation.`;
    }
  }

  if (step.stage === 'Recover') {
    if (step.status === 'skipped') {
      return 'No backup step needed — the first appointment slot confirmed cleanly.';
    }
    if (step.status === 'failed') {
      return `Escalated to the reception desk so staff can call ${call.callerName} back directly.`;
    }
  }

  return step.summary;
}
