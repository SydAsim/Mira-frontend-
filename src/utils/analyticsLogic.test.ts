import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnalyticsSummary,
  computeDoctorDeskMetrics,
  computeLatencySeries,
  computeOutcomeFunnel,
  getKpiVisualMeta,
} from './analyticsLogic';
import { CALL_RECORDS } from '../data/miraData';
import { CLINIC_TIME_SLOTS } from '../data/calendarData';

test('getKpiVisualMeta returns 8-point sparkline series and semantic color per KPI', () => {
  const callsMeta = getKpiVisualMeta('calls-handled', '7d');
  const bookingsMeta = getKpiVisualMeta('bookings-confirmed', '30d');
  const falseMeta = getKpiVisualMeta('false-confirmations', '1d');

  assert.equal(callsMeta.trendPoints.length, 8);
  assert.equal(bookingsMeta.trendPoints.length, 8);
  assert.equal(falseMeta.trendPoints.length, 8);
  assert.notEqual(callsMeta.color, bookingsMeta.color);
  assert.equal(falseMeta.color, '#DC626B');
});

test('computeAnalyticsSummary aggregates verification latency, languages, intents, and hourly slots', () => {
  const summary = computeAnalyticsSummary(CALL_RECORDS, CLINIC_TIME_SLOTS);
  assert.ok(summary.avgVerifyMs > 0);
  assert.ok(summary.avgDurationSec > 0);
  assert.equal(
    summary.urduCount + summary.englishCount + summary.bilingualCount,
    CALL_RECORDS.length
  );
  assert.equal(
    summary.confirmedCount +
      summary.recoveredCount +
      summary.failedCount +
      summary.cancelledCount,
    CALL_RECORDS.length
  );
  assert.ok(summary.intentCategories.length > 0);
  assert.equal(summary.languageBreakdown.length, 3);
  assert.equal(summary.hourlyLoad.length, 9);
});

test('computeDoctorDeskMetrics, computeOutcomeFunnel, and computeLatencySeries cover all calls accurately', () => {
  const allDocs = computeDoctorDeskMetrics(CALL_RECORDS, CLINIC_TIME_SLOTS, 'all');
  const totalDocCalls = allDocs.reduce((sum, d) => sum + d.calls, 0);
  assert.equal(totalDocCalls, CALL_RECORDS.length);

  const urduDocs = computeDoctorDeskMetrics(CALL_RECORDS, CLINIC_TIME_SLOTS, 'Urdu');
  const totalUrduCalls = urduDocs.reduce((sum, d) => sum + d.calls, 0);
  assert.equal(
    totalUrduCalls,
    CALL_RECORDS.filter((c) => c.language === 'Urdu').length
  );

  const funnel = computeOutcomeFunnel(CALL_RECORDS);
  assert.equal(funnel.length, 4);
  assert.equal(
    funnel.reduce((sum, f) => sum + f.count, 0),
    CALL_RECORDS.length
  );
  assert.ok(funnel.every((f) => f.sampleCallId !== undefined));

  const latency = computeLatencySeries(CALL_RECORDS);
  assert.equal(latency.length, 10);
  assert.ok(latency.every((p) => p.verifyMs > 0));
});
