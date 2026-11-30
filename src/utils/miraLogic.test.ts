import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEvaluationAggregates,
  computeCallPeriodCounts,
  computeLanguageDistribution,
  computeReceptionistStats,
  filterAndSortCalls,
  filterCallsByPeriod,
  filterCallsForDateSelection,
  formatCallRecencyLabel,
  formatDuration,
  getMostRecentCallId,
  getPlainStageNote,
  getReceptionistCallInfo,
  interpretCommandQuery,
  periodToDatePreset,
  resolvePeriodFromDateSelection,
} from './miraLogic';
import { CALL_RECORDS, EVALUATION_RUNS } from '../data/miraData';

test('filterCallsByPeriod and computeCallPeriodCounts segment Today, Weekly, and Monthly calls', () => {
  const counts = computeCallPeriodCounts(CALL_RECORDS, '2026-11-28');
  assert.equal(counts.today, 3);
  assert.equal(counts.weekly, 8);
  assert.equal(counts.monthly, CALL_RECORDS.length);
  assert.ok(counts.monthly > counts.weekly);

  const todayCalls = filterCallsByPeriod(CALL_RECORDS, 'today', '2026-11-28');
  assert.ok(todayCalls.every((c) => c.calendarDateIso === '2026-11-28'));

  const stats = computeReceptionistStats(CALL_RECORDS);
  assert.equal(
    stats.confirmed + stats.rescheduled + stats.cancelled + stats.needsCallback,
    stats.total
  );
  assert.ok(stats.cancelled >= 2);
  assert.ok(stats.needsCallback >= 2);
});

test('Overview date selection and All calls period filter stay strictly in sync and chronologically ordered', () => {
  assert.equal(periodToDatePreset('today'), '1d');
  assert.equal(periodToDatePreset('weekly'), '7d');
  assert.equal(periodToDatePreset('monthly'), '30d');

  const weekSelection = {
    preset: '7d' as const,
    startIso: '2026-11-22',
    endIso: '2026-11-28',
    compareEnabled: true,
  };
  assert.equal(resolvePeriodFromDateSelection(weekSelection, '2026-11-28'), 'weekly');
  const weekCalls = filterCallsForDateSelection(CALL_RECORDS, weekSelection, '2026-11-28');
  assert.equal(weekCalls.length, 8);

  const sortedWeek = filterAndSortCalls(weekCalls, {
    search: '',
    status: 'all',
    language: 'all',
    sortField: 'time',
    sortDirection: 'desc',
  });
  // Strict descending date + time order across Today (Nov 28) -> Nov 26 -> Nov 25 -> Nov 24 -> Nov 23
  assert.deepEqual(
    sortedWeek.map((c) => c.id),
    [
      'CALL-8492',
      'CALL-8491',
      'CALL-8475',
      'CALL-8483',
      'CALL-8490',
      'CALL-8479',
      'CALL-8486',
      'CALL-8489',
    ]
  );

  const customSelection = {
    preset: 'custom' as const,
    startIso: '2026-11-14',
    endIso: '2026-11-20',
    compareEnabled: true,
  };
  assert.equal(resolvePeriodFromDateSelection(customSelection, '2026-11-28'), 'custom');
  const customCalls = filterCallsForDateSelection(CALL_RECORDS, customSelection, '2026-11-28');
  assert.deepEqual(
    customCalls.map((c) => c.id),
    ['CALL-8468', 'CALL-8461']
  );

  assert.equal(getMostRecentCallId(CALL_RECORDS), 'CALL-8492');
  const latestCall = CALL_RECORDS.find((c) => c.id === 'CALL-8492')!;
  const secondTodayCall = CALL_RECORDS.find((c) => c.id === 'CALL-8491')!;
  const earlierTodayCall = CALL_RECORDS.find((c) => c.id === 'CALL-8475')!;
  const olderCall = CALL_RECORDS.find((c) => c.id === 'CALL-8483')!;

  assert.equal(formatCallRecencyLabel(latestCall, '2026-11-28'), 'Today · 10m ago');
  assert.equal(formatCallRecencyLabel(secondTodayCall, '2026-11-28'), 'Today · 23m ago');
  assert.equal(formatCallRecencyLabel(earlierTodayCall, '2026-11-28'), 'Today · 2h ago');
  assert.equal(formatCallRecencyLabel(olderCall, '2026-11-28'), 'Nov 26');
});

test('filterAndSortCalls filters by Urdu name, status, and sorts by duration', () => {
  const urduMatches = filterAndSortCalls(CALL_RECORDS, {
    search: 'قریشی',
    status: 'all',
    language: 'all',
    sortField: 'time',
    sortDirection: 'desc',
  });
  assert.equal(urduMatches.length, 1);
  assert.equal(urduMatches[0].id, 'CALL-8492');
  assert.equal(urduMatches[0].verifiedStatus, 'recovered');

  const failedOnly = filterAndSortCalls(CALL_RECORDS, {
    search: '',
    status: 'failed',
    language: 'all',
    sortField: 'duration',
    sortDirection: 'asc',
  });
  assert.ok(failedOnly.length >= 2);
  assert.ok(failedOnly.every((c) => c.verifiedStatus === 'failed'));
  assert.ok(failedOnly[0].durationSec <= failedOnly[1].durationSec);

  const callbackMatches = filterAndSortCalls(CALL_RECORDS, {
    search: 'callback',
    status: 'all',
    language: 'all',
    sortField: 'time',
    sortDirection: 'desc',
  });
  assert.ok(callbackMatches.length >= 2);
});

test('getReceptionistCallInfo translates technical call states into clear receptionist actions', () => {
  const rescheduled = getReceptionistCallInfo(CALL_RECORDS.find((c) => c.id === 'CALL-8492')!);
  assert.equal(rescheduled.deskStatusLabel, 'Rescheduled');
  assert.equal(rescheduled.slotPrimary, 'Thu 11:30 AM');
  assert.equal(rescheduled.slotDetail, 'Moved from 11:00 AM');

  const callback = getReceptionistCallInfo(CALL_RECORDS.find((c) => c.id === 'CALL-8491')!);
  assert.equal(callback.deskStatusLabel, 'Needs callback');
  assert.equal(callback.slotPrimary, 'Callback needed');
  assert.equal(callback.tone, 'failed');

  const cancelled = getReceptionistCallInfo(CALL_RECORDS.find((c) => c.id === 'CALL-8483')!);
  assert.equal(cancelled.deskStatusLabel, 'Cancelled');
  assert.equal(cancelled.tone, 'cancelled');

  const confirmed = getReceptionistCallInfo(CALL_RECORDS.find((c) => c.id === 'CALL-8490')!);
  assert.equal(confirmed.deskStatusLabel, 'Confirmed');
  assert.equal(confirmed.slotPrimary, 'Wed 4:00 PM');
});

test('interpretCommandQuery routes call IDs and semantic queries accurately', () => {
  const callJump = interpretCommandQuery('CALL-8492', CALL_RECORDS);
  assert.equal(callJump.targetTab, 'call-detail');
  assert.equal(callJump.targetCallId, 'CALL-8492');

  const analyticsJump = interpretCommandQuery('show analytics and utilization', CALL_RECORDS);
  assert.equal(analyticsJump.targetTab, 'analytics');

  const failFilter = interpretCommandQuery('/failed', CALL_RECORDS);
  assert.equal(failFilter.applyStatusFilter, 'failed');
  assert.equal(failFilter.targetTab, 'recent-calls');

  const recentJump = interpretCommandQuery('recent calls', CALL_RECORDS);
  assert.equal(recentJump.targetTab, 'recent-calls');
});

test('calculateEvaluationAggregates computes thesis comparison accurately', () => {
  const agg = calculateEvaluationAggregates(EVALUATION_RUNS);
  assert.equal(agg.totalRuns, 12);
  assert.equal(agg.totalCallsTested, 600);
  assert.ok(agg.miraAvgFalseRatePct < 1.5);
  assert.ok(agg.baselineAvgFalseRatePct > 10);
  assert.ok(agg.relativeReductionPct > 90);
});

test('computeLanguageDistribution and formatDuration return expected bounds', () => {
  const dist = computeLanguageDistribution(CALL_RECORDS);
  assert.equal(dist.urduSharePct + dist.englishSharePct, 100);
  assert.equal(formatDuration(145), '2:25');
  assert.equal(formatDuration(9), '0:09');
});

test('getPlainStageNote produces plain clinic English without SQL or raw JSON', () => {
  const sampleCall = CALL_RECORDS.find((c) => c.id === 'CALL-8489')!;
  const verifyStep = sampleCall.steps.find((s) => s.stage === 'Verify')!;
  const note = getPlainStageNote(verifyStep, sampleCall);
  assert.ok(!note.includes('SELECT'));
  assert.ok(!note.includes('rows='));
  assert.ok(note.includes('Dr. Nadia Raza') || note.includes('Bilal Ahmad'));
});
