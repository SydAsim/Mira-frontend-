import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEvaluationAggregates,
  computeLanguageDistribution,
  filterAndSortCalls,
  formatDuration,
  getPlainStageNote,
  interpretCommandQuery,
} from './miraLogic';
import { CALL_RECORDS, EVALUATION_RUNS } from '../data/miraData';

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
});

test('interpretCommandQuery routes call IDs and semantic queries accurately', () => {
  const callJump = interpretCommandQuery('CALL-8492', CALL_RECORDS);
  assert.equal(callJump.targetTab, 'call-detail');
  assert.equal(callJump.targetCallId, 'CALL-8492');

  const evalJump = interpretCommandQuery('show thesis baseline evaluation', CALL_RECORDS);
  assert.equal(evalJump.targetTab, 'evaluation');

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
