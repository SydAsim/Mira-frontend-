import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnalyticsSummary,
  DEFAULT_V2_PALETTE_SELECTION,
  filterCallsByClinicMode,
  getKpiVisualMeta,
  getOperationalNotifications,
  isGlassDashboardVersion,
  isTabAvailableForVersion,
  normalizeDashboardVersion,
  resolveActiveTabForVersion,
  resolveV2AccentTokens,
} from './v2DashboardLogic';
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

test('getOperationalNotifications surfaces unread failed and recovered call alerts', () => {
  const notifs = getOperationalNotifications(CALL_RECORDS);
  assert.equal(notifs.length, 2);
  assert.equal(notifs[0].tone, 'destructive');
  assert.equal(notifs[1].tone, 'warning');
  assert.ok(notifs.every((n) => n.unread));
});

test('filterCallsByClinicMode toggles between full bilingual list and English-only calls', () => {
  const bilingual = filterCallsByClinicMode(CALL_RECORDS, true);
  const englishOnly = filterCallsByClinicMode(CALL_RECORDS, false);
  assert.equal(bilingual.length, CALL_RECORDS.length);
  assert.ok(englishOnly.length > 0 && englishOnly.length < bilingual.length);
  assert.ok(englishOnly.every((c) => c.language === 'English'));
});

test('computeAnalyticsSummary aggregates verification latency, languages, outcomes, and hourly slots', () => {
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
  assert.ok(summary.intentBreakdown.length > 0);
  assert.ok(summary.intentCategories.length > 0);
  assert.equal(summary.languageBreakdown.length, 3);
  assert.equal(summary.outcomeReasons.length, 4);
  assert.equal(summary.hourlyLoad.length, 9);
});

test('normalizeDashboardVersion and isGlassDashboardVersion handle v1, v1.2, v2, and v3 safely', () => {
  assert.equal(normalizeDashboardVersion('v1'), 'v1');
  assert.equal(normalizeDashboardVersion('v1.2'), 'v1.2');
  assert.equal(normalizeDashboardVersion('v2'), 'v2');
  assert.equal(normalizeDashboardVersion('v3'), 'v3');
  assert.equal(normalizeDashboardVersion('invalid'), 'v2');
  assert.equal(normalizeDashboardVersion(null), 'v2');

  assert.equal(isGlassDashboardVersion('v1'), false);
  assert.equal(isGlassDashboardVersion('v1.2'), false);
  assert.equal(isGlassDashboardVersion('v2'), true);
  assert.equal(isGlassDashboardVersion('v3'), true);
});

test('resolveV2AccentTokens resolves default emerald, presets, and custom hex colors', () => {
  const defaultTokens = resolveV2AccentTokens(DEFAULT_V2_PALETTE_SELECTION, false);
  assert.equal(defaultTokens.primary, '#137A55');
  assert.equal(defaultTokens.cssVars['--v2-primary'], '#137A55');

  const cobaltTokens = resolveV2AccentTokens(
    { presetId: 'cobalt', customAccentHex: null },
    false
  );
  assert.equal(cobaltTokens.primary, '#1E40AF');

  const customTokens = resolveV2AccentTokens(
    { presetId: 'emerald', customAccentHex: '#7c3aed' },
    false
  );
  assert.equal(customTokens.primary, '#7C3AED');
  assert.equal(customTokens.silkDeepHex, '#7C3AED');
});

test('isTabAvailableForVersion and resolveActiveTabForVersion enable analytics across v2 and v3 while keeping settings out of v3', () => {
  assert.equal(isTabAvailableForVersion('overview', 'v3'), true);
  assert.equal(isTabAvailableForVersion('recent-calls', 'v3'), true);
  assert.equal(isTabAvailableForVersion('calendar', 'v3'), true);
  assert.equal(isTabAvailableForVersion('call-detail', 'v3'), true);
  assert.equal(isTabAvailableForVersion('live-calls', 'v3'), true);
  assert.equal(isTabAvailableForVersion('analytics', 'v3'), true);

  assert.equal(isTabAvailableForVersion('settings', 'v3'), false);

  assert.equal(isTabAvailableForVersion('analytics', 'v2'), true);
  assert.equal(isTabAvailableForVersion('settings', 'v2'), true);

  assert.equal(resolveActiveTabForVersion('settings', 'v3'), 'overview');
  assert.equal(resolveActiveTabForVersion('analytics', 'v3'), 'analytics');
  assert.equal(resolveActiveTabForVersion('calendar', 'v3'), 'calendar');
  assert.equal(resolveActiveTabForVersion('settings', 'v2'), 'settings');
});
