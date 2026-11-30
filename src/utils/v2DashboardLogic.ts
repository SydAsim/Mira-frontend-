import type { CallLanguage, CallRecord, ClinicTimeSlot, DatePresetKey } from '../types/mira';
import {
  getPalettePreset,
  getReadableTextOnHex,
  hexToRgbString,
  mixHexColors,
  normalizeHexColor,
  type PaletteSelection,
} from './paletteLogic';

export type DashboardVersion = 'v1' | 'v1.2' | 'v2' | 'v3';
export type GlassDashboardVersion = 'v2' | 'v3';

export function normalizeDashboardVersion(
  raw: string | null | undefined
): DashboardVersion {
  if (raw === 'v1' || raw === 'v1.2' || raw === 'v2' || raw === 'v3') return raw;
  return 'v2';
}

export function isGlassDashboardVersion(version: DashboardVersion): boolean {
  return version === 'v2' || version === 'v3';
}

export const DEFAULT_V2_PALETTE_SELECTION: PaletteSelection = {
  presetId: 'emerald',
  customAccentHex: null,
};

export interface V2AccentTokens {
  primary: string;
  primaryHover: string;
  primaryLight: string;
  primaryGlow: string;
  primarySoft: string;
  primarySoftSolid: string;
  primaryBorder: string;
  primaryFg: '#FFFFFF' | '#101418';
  primaryRgb: string;
  primaryLightRgb: string;
  silkLightHex: string;
  silkDeepHex: string;
  cssVars: Record<string, string>;
}

export function resolveV2AccentTokens(
  selection: PaletteSelection,
  darkMode: boolean
): V2AccentTokens {
  const preset = getPalettePreset(selection.presetId);
  const customHex = selection.customAccentHex
    ? normalizeHexColor(selection.customAccentHex)
    : null;

  const baseAccent =
    customHex ??
    (selection.presetId === 'emerald' ? '#137A55' : preset.tokens.accent);

  const primary = darkMode
    ? mixHexColors(baseAccent, '#FFFFFF', 0.78)
    : baseAccent;

  const primaryHover = mixHexColors(
    primary,
    darkMode ? '#FFFFFF' : '#000000',
    0.84
  );
  const primaryLight = mixHexColors(primary, '#FFFFFF', 0.68);
  const primaryGlow = mixHexColors(primary, '#FFFFFF', 0.44);

  const primaryRgb = hexToRgbString(primary);
  const primaryLightRgb = hexToRgbString(primaryLight);
  const primarySoft = darkMode
    ? `rgba(${primaryRgb}, 0.18)`
    : `rgba(${primaryRgb}, 0.13)`;
  const primarySoftSolid = mixHexColors(
    primary,
    darkMode ? '#131E26' : '#FFFFFF',
    darkMode ? 0.24 : 0.14
  );
  const primaryBorder = `rgba(${primaryRgb}, ${darkMode ? 0.38 : 0.32})`;
  const primaryFg = getReadableTextOnHex(primary);

  const silkLightHex = mixHexColors(primary, '#FFFFFF', 0.42);
  const silkDeepHex = primary;

  const cssVars: Record<string, string> = {
    '--v2-primary': primary,
    '--v2-primary-hover': primaryHover,
    '--v2-primary-light': primaryLight,
    '--v2-primary-glow': primaryGlow,
    '--v2-primary-soft': primarySoft,
    '--v2-primary-soft-solid': primarySoftSolid,
    '--v2-primary-border': primaryBorder,
    '--v2-primary-rgb': primaryRgb,
    '--v2-primary-light-rgb': primaryLightRgb,
    '--v2-primary-fg': primaryFg,
    '--v3-interactive-bg': darkMode ? `rgba(${primaryRgb}, 0.22)` : primarySoftSolid,
    '--v3-interactive-border': primaryBorder,
    '--mira-accent': primary,
    '--mira-accent-hover': primaryHover,
    '--mira-accent-tint': primarySoftSolid,
    '--mira-accent-tint-rgb': hexToRgbString(primarySoftSolid),
    '--mira-accent-border': mixHexColors(primary, darkMode ? '#1F2D38' : '#FFFFFF', 0.34),
    '--mira-accent-soft-border': mixHexColors(primary, darkMode ? '#1F2D38' : '#FFFFFF', 0.22),
    '--mira-accent-fg': primaryFg,
    '--mira-accent-rgb': primaryRgb,
  };

  return {
    primary,
    primaryHover,
    primaryLight,
    primaryGlow,
    primarySoft,
    primarySoftSolid,
    primaryBorder,
    primaryFg,
    primaryRgb,
    primaryLightRgb,
    silkLightHex,
    silkDeepHex,
    cssVars,
  };
}

export type V2Tab =
  | 'overview'
  | 'recent-calls'
  | 'calendar'
  | 'call-detail'
  | 'live-calls'
  | 'analytics'
  | 'settings';

const V3_REMOVED_TABS: ReadonlySet<V2Tab> = new Set([
  'settings',
]);

export function isTabAvailableForVersion(
  tab: V2Tab,
  version: 'v2' | 'v3'
): boolean {
  if (version === 'v3' && V3_REMOVED_TABS.has(tab)) return false;
  return true;
}

export function resolveActiveTabForVersion(
  tab: V2Tab,
  version: 'v2' | 'v3'
): V2Tab {
  return isTabAvailableForVersion(tab, version) ? tab : 'overview';
}

export interface OperationalNotification {
  id: string;
  callId: string;
  title: string;
  detail: string;
  timeLabel: string;
  tone: 'destructive' | 'warning' | 'success';
  unread: boolean;
}

export interface KpiVisualMeta {
  color: string;
  softBg: string;
  trendPoints: number[];
}

const SPARKLINE_SERIES: Record<DatePresetKey, Record<string, number[]>> = {
  '1d': {
    'calls-handled': [6, 9, 8, 12, 11, 15, 14, 18],
    'bookings-confirmed': [4, 6, 7, 9, 8, 11, 10, 14],
    'verified-rate': [98.4, 98.8, 99.0, 99.1, 99.2, 99.4, 99.5, 99.6],
    recoveries: [1, 2, 1, 2, 1, 1, 2, 1],
    'false-confirmations': [1, 0, 0, 1, 0, 0, 0, 0],
  },
  '7d': {
    'calls-handled': [44, 52, 48, 61, 57, 68, 63, 78],
    'bookings-confirmed': [31, 36, 34, 43, 41, 49, 46, 56],
    'verified-rate': [97.8, 98.2, 98.5, 98.7, 99.0, 99.1, 99.2, 99.3],
    recoveries: [6, 5, 7, 4, 6, 5, 3, 4],
    'false-confirmations': [4, 3, 3, 2, 2, 1, 2, 1],
  },
  '30d': {
    'calls-handled': [180, 205, 198, 224, 240, 255, 268, 290],
    'bookings-confirmed': [128, 144, 140, 160, 172, 186, 194, 212],
    'verified-rate': [96.9, 97.4, 97.9, 98.3, 98.6, 98.8, 99.0, 99.1],
    recoveries: [19, 17, 16, 15, 14, 15, 12, 10],
    'false-confirmations': [5, 4, 4, 3, 2, 2, 1, 1],
  },
  custom: {
    'calls-handled': [40, 48, 45, 58, 54, 63, 60, 72],
    'bookings-confirmed': [28, 34, 32, 41, 38, 46, 44, 52],
    'verified-rate': [97.6, 98.0, 98.4, 98.8, 98.9, 99.1, 99.2, 99.3],
    recoveries: [5, 6, 5, 4, 5, 4, 3, 3],
    'false-confirmations': [3, 3, 2, 2, 1, 1, 1, 1],
  },
};

export function getKpiVisualMeta(kpiId: string, preset: DatePresetKey): KpiVisualMeta {
  const seriesMap = SPARKLINE_SERIES[preset] ?? SPARKLINE_SERIES['7d'];
  const trendPoints = seriesMap[kpiId] ?? seriesMap['calls-handled'];

  switch (kpiId) {
    case 'calls-handled':
      return {
        color: '#13A876',
        softBg: 'rgba(19, 168, 118, 0.14)',
        trendPoints,
      };
    case 'bookings-confirmed':
      return {
        color: '#4F8CF6',
        softBg: 'rgba(79, 140, 246, 0.14)',
        trendPoints,
      };
    case 'verified-rate':
      return {
        color: '#137A55',
        softBg: 'rgba(19, 122, 85, 0.14)',
        trendPoints,
      };
    case 'recoveries':
      return {
        color: '#D99535',
        softBg: 'rgba(217, 149, 53, 0.15)',
        trendPoints,
      };
    default:
      return {
        color: '#DC626B',
        softBg: 'rgba(220, 98, 107, 0.15)',
        trendPoints,
      };
  }
}

export function getOperationalNotifications(
  calls: CallRecord[]
): OperationalNotification[] {
  const failed = calls.filter((c) => c.verifiedStatus === 'failed');
  const recovered = calls.filter((c) => c.verifiedStatus === 'recovered');

  const items: OperationalNotification[] = [];

  for (const call of failed.slice(0, 1)) {
    items.push({
      id: `notif-${call.id}`,
      callId: call.id,
      title: `${call.id} · Verification escalation`,
      detail: `${call.callerName} — ${call.intent}`,
      timeLabel: call.timeLabel,
      tone: 'destructive',
      unread: true,
    });
  }

  for (const call of recovered.slice(0, 1)) {
    items.push({
      id: `notif-${call.id}`,
      callId: call.id,
      title: `${call.id} · Slot conflict auto-recovered`,
      detail: `${call.slotAssigned ?? call.intent}`,
      timeLabel: call.timeLabel,
      tone: 'warning',
      unread: true,
    });
  }

  return items;
}

export function filterCallsByClinicMode(
  calls: CallRecord[],
  bilingualUrduEnabled: boolean
): CallRecord[] {
  if (bilingualUrduEnabled) return calls;
  return calls.filter((c) => c.language === 'English');
}

export interface AnalyticsSummary {
  avgVerifyMs: number;
  avgDurationSec: number;
  confirmedCount: number;
  recoveredCount: number;
  failedCount: number;
  cancelledCount: number;
  firstPassRatePct: number;
  urduCount: number;
  englishCount: number;
  bilingualCount: number;
  intentBreakdown: Array<{
    specialty: string;
    total: number;
    verified: number;
    recovered: number;
    failed: number;
    verifyRatePct: number;
    openSlots: number;
  }>;
  hourlyLoad: Array<{
    hourLabel: string;
    booked: number;
    open: number;
  }>;
  languageBreakdown: Array<{
    language: CallLanguage;
    count: number;
    sharePct: number;
    verifiedRatePct: number;
    avgDurationSec: number;
  }>;
  intentCategories: Array<{
    label: string;
    count: number;
    confirmed: number;
    sharePct: number;
  }>;
  outcomeReasons: Array<{
    id: 'verified' | 'recovered' | 'failed' | 'cancelled';
    label: string;
    count: number;
    sharePct: number;
    description: string;
    sampleCallId?: string;
  }>;
}

function classifyIntentCategory(intent: string): string {
  const lower = intent.toLowerCase();
  if (lower.includes('cancel')) return 'Cancellations & Changes';
  if (lower.includes('lab') || lower.includes('blood') || lower.includes('mri') || lower.includes('report')) {
    return 'Lab & Diagnostics';
  }
  if (lower.includes('follow-up') || lower.includes('follow up')) {
    return 'Follow-up Consultations';
  }
  if (lower.includes('physiotherapy') || lower.includes('dental') || lower.includes('vaccination')) {
    return 'Therapy, Dental & Vaccines';
  }
  return 'New Specialist Visits';
}

export function computeAnalyticsSummary(
  calls: CallRecord[],
  slots: ClinicTimeSlot[]
): AnalyticsSummary {
  const verifyLatencies = calls
    .flatMap((c) => c.steps)
    .filter((s) => s.stage === 'Verify' && s.durationMs > 0)
    .map((s) => s.durationMs);

  const avgVerifyMs =
    verifyLatencies.length > 0
      ? Math.round(
          verifyLatencies.reduce((acc, v) => acc + v, 0) / verifyLatencies.length
        )
      : 118;

  const avgDurationSec =
    calls.length > 0
      ? Math.round(
          calls.reduce((acc, c) => acc + c.durationSec, 0) / calls.length
        )
      : 0;

  const isCancelledCall = (c: CallRecord) =>
    c.intent.toLowerCase().includes('cancel') ||
    (c.slotAssigned?.toLowerCase().includes('cancelled') ?? false);

  const cancelledCount = calls.filter(isCancelledCall).length;
  const confirmedCount = calls.filter(
    (c) => c.verifiedStatus === 'verified' && !isCancelledCall(c)
  ).length;
  const recoveredCount = calls.filter((c) => c.verifiedStatus === 'recovered').length;
  const failedCount = calls.filter((c) => c.verifiedStatus === 'failed').length;
  const firstPassRatePct =
    calls.length > 0
      ? Number(
          (
            (calls.filter((c) => c.verifiedStatus === 'verified').length /
              calls.length) *
            100
          ).toFixed(1)
        )
      : 0;

  const urduCount = calls.filter((c) => c.language === 'Urdu').length;
  const englishCount = calls.filter((c) => c.language === 'English').length;
  const bilingualCount = calls.filter((c) => c.language === 'Bilingual').length;

  const specialtyBuckets = new Map<
    string,
    {
      specialty: string;
      total: number;
      verified: number;
      recovered: number;
      failed: number;
    }
  >();

  for (const call of calls) {
    const key = call.clinicDoctor;
    const prev = specialtyBuckets.get(key) ?? {
      specialty: key,
      total: 0,
      verified: 0,
      recovered: 0,
      failed: 0,
    };
    prev.total += 1;
    if (call.verifiedStatus === 'verified') prev.verified += 1;
    if (call.verifiedStatus === 'recovered') prev.recovered += 1;
    if (call.verifiedStatus === 'failed') prev.failed += 1;
    specialtyBuckets.set(key, prev);
  }

  const intentBreakdown = Array.from(specialtyBuckets.values())
    .map((row) => {
      const passing = row.verified + row.recovered;
      const verifyRatePct =
        row.total > 0 ? Math.round((passing / row.total) * 100) : 100;
      const openSlots = slots.filter(
        (s) => s.status === 'open' && s.doctor === row.specialty
      ).length;
      return {
        ...row,
        verifyRatePct,
        openSlots,
      };
    })
    .sort((a, b) => b.total - a.total);

  const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16];
  const hourlyLoad = hours.map((h) => {
    const atHour = slots.filter((s) => Math.floor(s.startHour) === h);
    const booked = atHour.filter((s) => s.status !== 'open').length;
    const open = atHour.filter((s) => s.status === 'open').length;
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return {
      hourLabel: `${h12} ${suffix}`,
      booked,
      open,
    };
  });

  const languages: CallLanguage[] = ['Urdu', 'Bilingual', 'English'];
  const languageBreakdown = languages.map((lang) => {
    const matching = calls.filter((c) => c.language === lang);
    const count = matching.length;
    const sharePct =
      calls.length > 0 ? Math.round((count / calls.length) * 100) : 0;
    const passing = matching.filter(
      (c) => c.verifiedStatus === 'verified' || c.verifiedStatus === 'recovered'
    ).length;
    const verifiedRatePct =
      count > 0 ? Math.round((passing / count) * 100) : 0;
    const langAvgDurationSec =
      count > 0
        ? Math.round(
            matching.reduce((acc, c) => acc + c.durationSec, 0) / count
          )
        : 0;
    return {
      language: lang,
      count,
      sharePct,
      verifiedRatePct,
      avgDurationSec: langAvgDurationSec,
    };
  });

  const categoryMap = new Map<
    string,
    { label: string; count: number; confirmed: number }
  >();
  for (const call of calls) {
    const label = classifyIntentCategory(call.intent);
    const prev = categoryMap.get(label) ?? { label, count: 0, confirmed: 0 };
    prev.count += 1;
    if (call.verifiedStatus === 'verified' || call.verifiedStatus === 'recovered') {
      prev.confirmed += 1;
    }
    categoryMap.set(label, prev);
  }
  const intentCategories = Array.from(categoryMap.values())
    .map((item) => ({
      ...item,
      sharePct: calls.length > 0 ? Math.round((item.count / calls.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const pctOfCalls = (count: number) =>
    calls.length > 0 ? Math.round((count / calls.length) * 100) : 0;

  const outcomeReasons: AnalyticsSummary['outcomeReasons'] = [
    {
      id: 'verified',
      label: 'First-pass confirmed',
      count: confirmedCount,
      sharePct: pctOfCalls(confirmedCount),
      description: 'Slot verified in clinic database on initial booking attempt.',
      sampleCallId: calls.find(
        (c) => c.verifiedStatus === 'verified' && !isCancelledCall(c)
      )?.id,
    },
    {
      id: 'recovered',
      label: 'Conflict auto-recovered',
      count: recoveredCount,
      sharePct: pctOfCalls(recoveredCount),
      description: 'Concurrent lock detected before speech; moved caller to open slot.',
      sampleCallId: calls.find((c) => c.verifiedStatus === 'recovered')?.id,
    },
    {
      id: 'failed',
      label: 'Front-desk callback needed',
      count: failedCount,
      sharePct: pctOfCalls(failedCount),
      description: 'External gateway or prerequisite mismatch routed safely to reception.',
      sampleCallId: calls.find((c) => c.verifiedStatus === 'failed')?.id,
    },
    {
      id: 'cancelled',
      label: 'Cleanly cancelled',
      count: cancelledCount,
      sharePct: pctOfCalls(cancelledCount),
      description: 'Appointment released and verified open for incoming callers.',
      sampleCallId: calls.find(isCancelledCall)?.id,
    },
  ];

  return {
    avgVerifyMs,
    avgDurationSec,
    confirmedCount,
    recoveredCount,
    failedCount,
    cancelledCount,
    firstPassRatePct,
    urduCount,
    englishCount,
    bilingualCount,
    intentBreakdown,
    hourlyLoad,
    languageBreakdown,
    intentCategories,
    outcomeReasons,
  };
}
