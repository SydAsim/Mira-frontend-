import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  Activity,
  Bell,
  Calendar,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  LayoutDashboard,
  Layers,
  Menu,
  Moon,
  PhoneCall,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import type {
  CallLanguage,
  ClinicTimeSlot,
  DatePresetKey,
  DateRangeSelection,
  MiraTab,
  VerificationOutcome,
} from '../../types/mira';
import {
  CALL_RECORDS,
  CLINIC_USER,
  INITIAL_LIVE_SESSIONS,
} from '../../data/miraData';
import { TODAY_ISO } from '../../data/calendarData';
import { type SlotEditInput } from '../../utils/calendarLogic';
import {
  computeOverviewMetricsForRange,
  formatDateRangeLabel,
  getPresetRange,
  shiftDateRange,
} from '../../utils/dateRangeLogic';
import {
  DASHBOARD_PALETTES,
  getPalettePreset,
  type PaletteSelection,
} from '../../utils/paletteLogic';
import {
  DEFAULT_V2_PALETTE_SELECTION,
  filterCallsByClinicMode,
  getOperationalNotifications,
  isTabAvailableForVersion,
  resolveActiveTabForVersion,
  resolveV2AccentTokens,
  type DashboardVersion,
  type V2Tab,
} from '../../utils/v2DashboardLogic';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../ui/sheet';
import { Switch } from '../ui/switch';
import { AnalyticsScreen } from '../AnalyticsScreen';
import { CalendarScreen } from '../CalendarScreen';
import { CallDetailScreen } from '../CallDetailScreen';
import { CommandPaletteModal } from '../CommandPaletteModal';
import { LiveCallsScreen } from '../LiveCallsScreen';
import { RecentCallsTable } from '../RecentCallsTable';
import { ThemePalettePicker } from '../ThemePalettePicker';
import { CallInspectSheetV2 } from './CallInspectSheetV2';
import { CallsByDayCardV2 } from './CallsByDayCardV2';
import { KpiSparklineCard } from './KpiSparklineCard';
import { LiquidGlassBackdrop } from './LiquidGlassBackdrop';
import { SettingsScreenV2 } from './SettingsScreenV2';
import { VerificationPerformanceCardV2 } from './VerificationPerformanceCardV2';
import {
  VerificationTraceCardV2,
  type TraceFilterTab,
} from './VerificationTraceCardV2';

const V2_PALETTE_STORAGE_KEY = 'mira-dashboard-palette-v2';

function loadInitialV2Palette(): PaletteSelection {
  try {
    const raw = window.localStorage.getItem(V2_PALETTE_STORAGE_KEY);
    if (!raw) return DEFAULT_V2_PALETTE_SELECTION;
    const parsed = JSON.parse(raw) as Partial<PaletteSelection>;
    const validPreset = DASHBOARD_PALETTES.some((p) => p.id === parsed.presetId);
    if (!validPreset || !parsed.presetId) return DEFAULT_V2_PALETTE_SELECTION;
    return {
      presetId: parsed.presetId,
      customAccentHex:
        typeof parsed.customAccentHex === 'string' ? parsed.customAccentHex : null,
    };
  } catch {
    return DEFAULT_V2_PALETTE_SELECTION;
  }
}

interface DashboardV2Props {
  version?: 'v2' | 'v3';
  clinicSlots: ClinicTimeSlot[];
  onAddSlot: (slot: ClinicTimeSlot) => void;
  onUpdateSlot: (slotId: string, patch: SlotEditInput) => void;
  onReleaseSlot: (slotId: string) => void;
  selectedCallId: string;
  onSelectCallId: (callId: string) => void;
  dateSelection: DateRangeSelection;
  onDateSelectionChange: (next: DateRangeSelection) => void;
  selectedCalendarDate: string;
  onSelectedCalendarDateChange: (dateIso: string) => void;
  bilingualMode: boolean;
  onBilingualModeChange: (enabled: boolean) => void;
  darkMode: boolean;
  onDarkModeChange: (enabled: boolean) => void;
  onSwitchVersion: (version: DashboardVersion) => void;
  isCommandOpen: boolean;
  onOpenCommandChange: (open: boolean) => void;
}

const V2_NAV_ITEMS: Array<{
  id: V2Tab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'recent-calls', label: 'All Calls', icon: History },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'call-detail', label: 'Call Detail', icon: PhoneCall },
  { id: 'live-calls', label: 'Live Calls', icon: Activity },
  { id: 'analytics', label: 'Analytics', icon: ChartNoAxesCombined },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const SCREEN_META: Record<V2Tab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Overview',
    subtitle: 'Your MIRA performance at a glance',
  },
  'recent-calls': {
    title: 'All Calls',
    subtitle: 'Track Today, Weekly, and Monthly patient calls, bookings & front-desk callbacks',
  },
  calendar: {
    title: 'Calendar',
    subtitle: 'Manage clinic appointment slots, bookings & reception edits',
  },
  'call-detail': {
    title: 'Call Detail',
    subtitle: 'Bilingual transcript, audio timeline & post-condition database query',
  },
  'live-calls': {
    title: 'Live Calls',
    subtitle: 'Active voice verification sessions gated before spoken confirmation',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Call resolution trends, clinic slot utilization & doctor desk metrics',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Verification gate policies, reception language mode & visual preferences',
  },
};

const PRESETS: Array<{ id: Exclude<DatePresetKey, 'custom'>; label: string }> = [
  { id: '1d', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
];

function MiraWaveformLogo({ solid = false }: { solid?: boolean }) {
  const heights = [12, 22, 30, 18, 12];
  return (
    <div
      className={`w-10 h-10 rounded-[14px] bg-[var(--v2-primary-soft)] border flex items-center justify-center gap-[3px] shadow-xs shrink-0 ${
        solid
          ? 'border-[var(--v2-border)]'
          : 'border-white/80 dark:border-white/18'
      }`}
      aria-hidden="true"
    >
      {heights.map((h, i) => (
        <span
          key={i}
          className="w-[3.5px] rounded-full"
          style={{
            height: `${h}px`,
            background: solid
              ? 'var(--v2-primary)'
              : 'linear-gradient(180deg, var(--v2-primary-glow) 0%, var(--v2-primary) 100%)',
          }}
        />
      ))}
    </div>
  );
}

export function DashboardV2({
  version = 'v2',
  clinicSlots,
  onAddSlot,
  onUpdateSlot,
  onReleaseSlot,
  selectedCallId,
  onSelectCallId,
  dateSelection,
  onDateSelectionChange,
  selectedCalendarDate,
  onSelectedCalendarDateChange,
  bilingualMode,
  onBilingualModeChange,
  darkMode,
  onDarkModeChange,
  onSwitchVersion,
  isCommandOpen,
  onOpenCommandChange,
}: DashboardV2Props) {
  const [activeTab, setActiveTab] = useState<V2Tab>('overview');

  useEffect(() => {
    setActiveTab((prev) => resolveActiveTabForVersion(prev, version));
  }, [version]);
  const [traceFilterTab, setTraceFilterTab] = useState<TraceFilterTab>('key');
  const [inspectCallId, setInspectCallId] = useState<string | null>(null);
  const [isInspectOpen, setIsInspectOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDatePopoverOpen, setIsDatePopoverOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Overview Today-only Recent Calls local filters (independent of All Calls)
  const [overviewStatusFilter, setOverviewStatusFilter] = useState<'all' | VerificationOutcome>('all');
  const [overviewLanguageFilter, setOverviewLanguageFilter] = useState<'all' | CallLanguage>('all');
  const [overviewSearchQuery, setOverviewSearchQuery] = useState('');

  // All Calls full log filters
  const [recentStatusFilter, setRecentStatusFilter] = useState<'all' | VerificationOutcome>('all');
  const [recentLanguageFilter, setRecentLanguageFilter] = useState<'all' | CallLanguage>('all');
  const [recentSearchQuery, setRecentSearchQuery] = useState('');

  // Custom date drafts
  const [draftStart, setDraftStart] = useState(dateSelection.startIso);
  const [draftEnd, setDraftEnd] = useState(dateSelection.endIso);
  const [dateError, setDateError] = useState<string | null>(null);
  const [v2PaletteSelection, setV2PaletteSelection] = useState<PaletteSelection>(
    loadInitialV2Palette
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        V2_PALETTE_STORAGE_KEY,
        JSON.stringify(v2PaletteSelection)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [v2PaletteSelection]);

  const accentTokens = useMemo(
    () => resolveV2AccentTokens(v2PaletteSelection, darkMode),
    [v2PaletteSelection, darkMode]
  );

  const handleV2PaletteChange = (next: PaletteSelection) => {
    const prevPreset = getPalettePreset(v2PaletteSelection.presetId);
    const nextPreset = getPalettePreset(next.presetId);
    setV2PaletteSelection(next);
    if (nextPreset.isDark && !darkMode) {
      onDarkModeChange(true);
    } else if (!nextPreset.isDark && prevPreset.isDark && darkMode) {
      onDarkModeChange(false);
    }
  };

  const visibleCalls = useMemo(
    () => filterCallsByClinicMode(CALL_RECORDS, bilingualMode),
    [bilingualMode]
  );

  const overviewMetrics = useMemo(
    () => computeOverviewMetricsForRange(dateSelection, TODAY_ISO),
    [dateSelection]
  );

  const notifications = useMemo(
    () => getOperationalNotifications(CALL_RECORDS),
    []
  );

  const inspectCall = useMemo(
    () => CALL_RECORDS.find((c) => c.id === inspectCallId) ?? null,
    [inspectCallId]
  );

  const activeRangeLabel = formatDateRangeLabel(
    dateSelection.startIso,
    dateSelection.endIso
  );

  const handlePresetClick = (preset: Exclude<DatePresetKey, 'custom'>) => {
    const next = getPresetRange(preset, TODAY_ISO);
    setDraftStart(next.startIso);
    setDraftEnd(next.endIso);
    setDateError(null);
    onDateSelectionChange({
      ...dateSelection,
      preset,
      startIso: next.startIso,
      endIso: next.endIso,
    });
  };

  const handleShiftPeriod = (dir: -1 | 1) => {
    const shifted = shiftDateRange(
      dateSelection.startIso,
      dateSelection.endIso,
      dir,
      TODAY_ISO
    );
    setDraftStart(shifted.startIso);
    setDraftEnd(shifted.endIso);
    onDateSelectionChange({
      ...dateSelection,
      preset: 'custom',
      startIso: shifted.startIso,
      endIso: shifted.endIso,
    });
  };

  const handleApplyCustomRange = () => {
    if (!draftStart || !draftEnd) {
      setDateError('Select both start and end dates.');
      return;
    }
    if (draftStart > draftEnd) {
      setDateError('Start date must be on or before end date.');
      return;
    }
    setDateError(null);
    onDateSelectionChange({
      ...dateSelection,
      preset: 'custom',
      startIso: draftStart,
      endIso: draftEnd > TODAY_ISO ? TODAY_ISO : draftEnd,
    });
    setIsDatePopoverOpen(false);
  };

  const handleInspectCall = (callId: string) => {
    setInspectCallId(callId);
    setIsInspectOpen(true);
  };

  const handleOpenFullCallDetail = (callId: string) => {
    onSelectCallId(callId);
    setActiveTab('call-detail');
  };

  const handleInspectMetric = (metricId: string) => {
    if (metricId === 'analytics') {
      setActiveTab('analytics');
      return;
    }
    if (metricId === 'recoveries') {
      setRecentStatusFilter('recovered');
    } else if (metricId === 'false-confirmations') {
      setRecentStatusFilter('failed');
    } else if (metricId === 'bookings-confirmed' || metricId === 'verified-rate') {
      setRecentStatusFilter('verified');
    } else {
      setRecentStatusFilter('all');
    }
    setActiveTab('recent-calls');
  };

  const handleExportCsv = () => {
    const header = [
      'call_id',
      'caller',
      'phone',
      'language',
      'intent',
      'final_state',
      'verification',
      'duration',
      'time',
    ];
    const rows = CALL_RECORDS.map((c) => [
      c.id,
      `"${c.callerName.replace(/"/g, '""')}"`,
      c.maskedPhone,
      c.language,
      `"${c.intent}"`,
      c.finalState,
      `"${c.verifiedLabel}"`,
      c.durationLabel,
      c.timeLabel,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mira-calls-${dateSelection.startIso}-to-${dateSelection.endIso}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportNotice(
      `Exported ${CALL_RECORDS.length} call traces (${overviewMetrics.rangeLabel})`
    );
    window.setTimeout(() => setExportNotice(null), 3200);
  };

  const renderSidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between gap-4">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 pt-1 pb-5">
          <MiraWaveformLogo solid={version === 'v3'} />
          <div className="min-w-0">
            <div className="text-[19px] font-extrabold tracking-[-0.025em] text-[var(--v2-primary)] leading-none">
              MIRA
            </div>
            <div className="text-[11.5px] font-medium text-[var(--v2-muted)] mt-1 truncate">
              Voice Receptionist
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Primary navigation">
          {V2_NAV_ITEMS.filter((item) =>
            isTabAvailableForVersion(item.id, version)
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  onNavigate?.();
                }}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-[14px] text-[13.5px] font-medium transition-all duration-200 ${
                  active
                    ? 'mira-glass-interactive text-[var(--v2-primary)] font-semibold'
                    : version === 'v3'
                      ? 'text-[var(--v2-muted)] hover:bg-[var(--mira-surface-muted)] hover:text-[var(--v2-text)] border border-transparent'
                      : 'text-[var(--v2-muted)] hover:bg-white/40 dark:hover:bg-white/8 hover:text-[var(--v2-text)] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-[17px] h-[17px] shrink-0" strokeWidth={active ? 1.9 : 1.6} />
                  <span className="truncate">{item.label}</span>
                </span>

                {item.id === 'recent-calls' && (
                  <span
                    className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full ${
                      active
                        ? 'bg-[var(--v2-primary)] text-[var(--v2-primary-fg)]'
                        : version === 'v3'
                          ? 'bg-[var(--mira-surface-muted)] text-[var(--v2-muted)] border border-[var(--v2-border)]'
                          : 'bg-white/50 dark:bg-slate-800/70 text-[var(--v2-muted)] border border-white/60 dark:border-white/10'
                    }`}
                  >
                    {CALL_RECORDS.length}
                  </span>
                )}

                {item.id === 'live-calls' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full bg-[var(--v2-primary-soft)] border border-[var(--v2-primary-border)] text-[var(--v2-primary)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--v2-primary)]" aria-hidden="true" />
                    <span>{INITIAL_LIVE_SESSIONS.length}</span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Clinic Mode Glass Card (v2 only) */}
      {version !== 'v3' && (
        <div className="mira-glass-row rounded-[18px] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  bilingualMode ? 'bg-[var(--v2-primary)]' : 'bg-slate-400'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-[var(--v2-text)] leading-tight truncate">
                  Clinic Mode
                </div>
                <div className="text-[11px] text-[var(--v2-muted)] mt-0.5 truncate">
                  {bilingualMode ? 'Urdu & English' : 'English Only'}
                </div>
              </div>
            </div>

            <Switch
              aria-label="Toggle Clinic Mode (Urdu & English)"
              checked={bilingualMode}
              onCheckedChange={onBilingualModeChange}
            />
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div
      data-dark={darkMode ? 'true' : 'false'}
      style={accentTokens.cssVars as CSSProperties}
      className={`mira-v2-root ${
        version === 'v3' ? 'mira-v3-soft' : ''
      } relative min-h-screen w-full overflow-x-hidden`}
    >
      <LiquidGlassBackdrop
        variant={version}
        primaryRgb={accentTokens.primaryRgb}
        silkLightHex={accentTokens.silkLightHex}
        silkDeepHex={accentTokens.silkDeepHex}
      />

      {/* Main Responsive Shell */}
      <div
        className={
          version === 'v3'
            ? 'relative z-10 min-h-screen w-full flex flex-col lg:flex-row'
            : 'relative z-10 mx-auto max-w-[1680px] p-3 sm:p-4 lg:p-5 flex flex-col lg:flex-row gap-4 lg:gap-5'
        }
      >
        {/* Desktop Sidebar (Fixed flush to left edge in v3, floating sticky glass in v2) */}
        <aside
          className={
            version === 'v3'
              ? 'hidden lg:flex lg:w-[228px] shrink-0 flex-col bg-[var(--v3-primary-bg)] border-r border-[var(--v3-primary-border)] p-4 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 overflow-y-auto'
              : 'hidden lg:flex lg:w-[228px] shrink-0 flex-col mira-glass-primary rounded-[26px] p-4 lg:sticky lg:top-5 lg:h-[calc(100vh-40px)]'
          }
          aria-label={`MIRA ${version} sidebar`}
        >
          {renderSidebarBody()}
        </aside>

        {/* Mobile Drawer Sidebar */}
        <Sheet open={isMobileSidebarOpen} onOpenChange={setIsMobileSidebarOpen}>
          <SheetContent side="left" className="p-4">
            <SheetHeader className="sr-only">
              <SheetTitle>MIRA Navigation</SheetTitle>
            </SheetHeader>
            {renderSidebarBody(() => setIsMobileSidebarOpen(false))}
          </SheetContent>
        </Sheet>

        {/* Main Workspace Column */}
        <div className={version === 'v3' ? 'flex-1 min-w-0 lg:pl-[228px]' : 'flex-1 min-w-0 flex flex-col gap-4'}>
          <div
            className={
              version === 'v3'
                ? 'mx-auto max-w-[1452px] w-full p-3 sm:p-4 lg:p-5 flex flex-col gap-4'
                : 'flex flex-col gap-4'
            }
          >
            {/* Top Glass Header Bar */}
            <header className="flex flex-wrap items-center justify-between gap-3">
              {/* Left: Mobile Menu + Global Search */}
              <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(true)}
                  aria-label="Open navigation drawer"
                  className="lg:hidden w-10 h-10 rounded-full mira-glass-floating flex items-center justify-center text-[var(--v2-text)] shrink-0"
                >
                  <Menu className="w-4 h-4" strokeWidth={1.75} />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenCommandChange(true)}
                  aria-label="Search calls, Urdu names, traces (Command K)"
                  className={`flex items-center justify-between gap-4 w-full max-w-[390px] h-11 px-4 rounded-full mira-glass-floating text-[13px] text-[var(--v2-muted)] hover:shadow-[var(--v2-glass-shadow-hover)] ${
                    version === 'v3' ? 'hover:border-[var(--v2-border-subtle)]' : 'hover:border-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Search className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">Search calls, Urdu names, traces...</span>
                  </span>
                  <kbd
                    className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-[8px] text-[11px] font-semibold text-[var(--v2-muted)] shrink-0 ${
                      version === 'v3'
                        ? 'bg-[var(--mira-surface-muted)] border border-[var(--v2-border)]'
                        : 'bg-white/55 dark:bg-slate-800/80 border border-white/75 dark:border-white/15'
                    }`}
                  >
                    ⌘ K
                  </kbd>
                </button>
              </div>

            {/* Right: Version Switcher, Theme Switch, Notifications, Profile */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {exportNotice && (
                <Badge variant="success" role="status">
                  {exportNotice}
                </Badge>
              )}

              {/* v1 / v1.2 / v2 / v3 Dashboard Version Switch */}
              <div
                className="inline-flex items-center p-1 rounded-full mira-glass-floating"
                role="group"
                aria-label="Dashboard version switcher"
              >
                <button
                  type="button"
                  onClick={() => onSwitchVersion('v1')}
                  className="px-2.5 py-1 rounded-full text-[11.5px] font-medium text-[var(--v2-muted)] hover:text-[var(--v2-text)] transition-colors"
                >
                  v1 Classic
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchVersion('v1.2')}
                  className="px-2.5 py-1 rounded-full text-[11.5px] font-medium text-[var(--v2-muted)] hover:text-[var(--v2-text)] transition-colors"
                >
                  v1.2
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchVersion('v2')}
                  aria-pressed={version === 'v2'}
                  className={`px-2.5 py-1 rounded-full text-[11.5px] transition-all ${
                    version === 'v2'
                      ? 'font-semibold text-[var(--v2-primary-fg)] shadow-xs'
                      : 'font-medium text-[var(--v2-muted)] hover:text-[var(--v2-text)]'
                  }`}
                  style={
                    version === 'v2'
                      ? {
                          background:
                            'linear-gradient(180deg, var(--v2-primary-glow) 0%, var(--v2-primary) 100%)',
                        }
                      : undefined
                  }
                >
                  v2 Glass
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchVersion('v3')}
                  aria-pressed={version === 'v3'}
                  className={`px-2.5 py-1 rounded-full text-[11.5px] transition-all ${
                    version === 'v3'
                      ? 'font-semibold text-[var(--v2-primary-fg)] shadow-xs'
                      : 'font-medium text-[var(--v2-muted)] hover:text-[var(--v2-text)]'
                  }`}
                  style={
                    version === 'v3'
                      ? {
                          background: 'var(--v2-primary)',
                        }
                      : undefined
                  }
                >
                  v3 Glass
                </button>
              </div>

              {/* Frosted Glass Color Changer */}
              <div className="hidden sm:block">
                <ThemePalettePicker
                  variant="glass"
                  value={v2PaletteSelection}
                  onChange={handleV2PaletteChange}
                  defaultSelection={DEFAULT_V2_PALETTE_SELECTION}
                />
              </div>
              <div className="sm:hidden">
                <ThemePalettePicker
                  variant="glass"
                  compact
                  value={v2PaletteSelection}
                  onChange={handleV2PaletteChange}
                  defaultSelection={DEFAULT_V2_PALETTE_SELECTION}
                />
              </div>

              {/* Light / Dark Theme Switch */}
              <button
                type="button"
                onClick={() => onDarkModeChange(!darkMode)}
                aria-label={darkMode ? 'Switch to light glass theme' : 'Switch to dark glass theme'}
                title={darkMode ? 'Light glass mode' : 'Dark glass mode'}
                className="w-10 h-10 rounded-full mira-glass-floating flex items-center justify-center text-[var(--v2-text)] hover:text-[var(--v2-primary)]"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4" strokeWidth={1.75} />
                ) : (
                  <Moon className="w-4 h-4" strokeWidth={1.75} />
                )}
              </button>

              {version !== 'v3' && (
                <>
                  {/* Notification Bell Popover */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        aria-label="Open notifications (2 unread)"
                        className="relative w-10 h-10 rounded-full mira-glass-floating flex items-center justify-center text-[var(--v2-text)] hover:text-[var(--v2-primary)]"
                      >
                        <Bell className="w-4 h-4" strokeWidth={1.75} />
                        {notifications.length > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E14D58] text-white text-[10px] font-bold tabular-nums flex items-center justify-center shadow-xs">
                            {notifications.length}
                          </span>
                        )}
                      </button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-[340px] p-3.5">
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-xs font-semibold text-[var(--v2-text)]">
                          Verification Alerts
                        </span>
                        <Badge variant="outline">{notifications.length} active</Badge>
                      </div>
                      <div className="space-y-2">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleInspectCall(n.callId)}
                            className="mira-glass-row w-full text-left rounded-xl p-2.5 hover:border-white/90"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[var(--v2-text)]">
                                {n.title}
                              </span>
                              <span className="text-[11px] text-[var(--v2-muted)] tabular-nums">
                                {n.timeLabel}
                              </span>
                            </div>
                            <div className="text-xs text-[var(--v2-muted)] mt-0.5 truncate">
                              {n.detail}
                            </div>
                          </button>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>

                  {/* Profile Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label="Open operator profile menu"
                        className="flex items-center gap-2.5 h-11 pl-1.5 pr-3 rounded-full mira-glass-floating hover:border-white"
                      >
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={CLINIC_USER.avatarUrl} alt={CLINIC_USER.name} />
                          <AvatarFallback>HM</AvatarFallback>
                        </Avatar>
                        <div className="hidden sm:block text-left leading-tight">
                          <div className="text-[12.5px] font-semibold text-[var(--v2-text)]">
                            {CLINIC_USER.name}
                          </div>
                          <div className="text-[10.5px] text-[var(--v2-muted)]">
                            {CLINIC_USER.role}
                          </div>
                        </div>
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--v2-muted)]" strokeWidth={1.75} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel>{CLINIC_USER.email}</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setActiveTab('settings')}>
                        <Settings className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Dashboard Settings</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveTab('analytics')}>
                        <ChartNoAxesCombined className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Open Analytics</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onDarkModeChange(!darkMode)}>
                        {darkMode ? (
                          <Sun className="w-3.5 h-3.5" strokeWidth={1.75} />
                        ) : (
                          <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />
                        )}
                        <span>{darkMode ? 'Light Glass Mode' : 'Dark Glass Mode'}</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => onSwitchVersion('v3')}
                      >
                        <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Switch to v3 Glass</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onSwitchVersion('v1')}>
                        <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Switch to v1 Classic</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onSwitchVersion('v1.2')}>
                        <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Switch to v1.2</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
          </header>

          {/* Screen Title & Contextual Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
            <div>
              <h1 className="text-[28px] font-bold tracking-[-0.025em] text-[var(--v2-text)] leading-tight">
                {SCREEN_META[activeTab].title}
              </h1>
              <p className="text-[13px] text-[var(--v2-muted)] mt-0.5">
                {SCREEN_META[activeTab].subtitle}
              </p>
            </div>

            {(activeTab === 'overview' || activeTab === 'analytics') && (
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Today | 7D | 30D Segmented Filter */}
                <div
                  className="inline-flex items-center p-1 rounded-full mira-glass-floating"
                  role="group"
                  aria-label="Reporting window presets"
                >
                  {PRESETS.map((p) => {
                    const active = dateSelection.preset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handlePresetClick(p.id)}
                        aria-pressed={active}
                        className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all duration-200 ${
                          active
                            ? 'text-[var(--v2-primary-fg)]'
                            : 'text-[var(--v2-muted)] hover:text-[var(--v2-text)]'
                        }`}
                        style={
                          active
                            ? version === 'v3'
                              ? {
                                  background: 'var(--v2-primary)',
                                }
                              : {
                                  background:
                                    'linear-gradient(180deg, var(--v2-primary-glow) 0%, var(--v2-primary) 100%)',
                                  boxShadow:
                                    '0 4px 12px rgba(var(--v2-primary-rgb), 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
                                }
                            : undefined
                        }
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                {/* Date Range Popover */}
                <Popover open={isDatePopoverOpen} onOpenChange={setIsDatePopoverOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label={`Select date range (${activeRangeLabel})`}
                      className={`inline-flex items-center gap-2 h-10 px-4 rounded-full mira-glass-floating text-[12.5px] font-medium text-[var(--v2-text)] ${
                        version === 'v3' ? 'hover:border-[var(--v2-border-subtle)]' : 'hover:border-white'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5 text-[var(--v2-primary)]" strokeWidth={1.75} />
                      <span className="tabular-nums">{activeRangeLabel}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[var(--v2-muted)]" strokeWidth={1.75} />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-[320px] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--v2-text)]">
                        Reporting Range
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleShiftPeriod(-1)}
                          aria-label="Previous period"
                          className="w-7 h-7 rounded-full border border-[var(--v2-border)] flex items-center justify-center text-[var(--v2-muted)] hover:text-[var(--v2-text)]"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          disabled={dateSelection.endIso >= TODAY_ISO}
                          onClick={() => handleShiftPeriod(1)}
                          aria-label="Next period"
                          className="w-7 h-7 rounded-full border border-[var(--v2-border)] flex items-center justify-center text-[var(--v2-muted)] hover:text-[var(--v2-text)] disabled:opacity-35"
                        >
                          <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      {PRESETS.map((p) => {
                        const bounds = getPresetRange(p.id, TODAY_ISO);
                        const active = dateSelection.preset === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              handlePresetClick(p.id);
                              setIsDatePopoverOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs transition-colors ${
                              active
                                ? 'bg-[var(--v2-primary-soft)] text-[var(--v2-primary)] font-semibold'
                                : 'hover:bg-slate-900/5 dark:hover:bg-white/5 text-[var(--v2-text)]'
                            }`}
                          >
                            <span>{p.label}</span>
                            <span className="inline-flex items-center gap-1.5 tabular-nums opacity-80">
                              <span>{formatDateRangeLabel(bounds.startIso, bounds.endIso)}</span>
                              {active && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-[var(--v2-border)] space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-[11px] text-[var(--v2-muted)]">
                          From
                          <input
                            type="date"
                            value={draftStart}
                            max={TODAY_ISO}
                            onChange={(e) => {
                              setDraftStart(e.target.value);
                              setDateError(null);
                            }}
                            className="mt-1 w-full h-8 px-2 rounded-lg border border-[var(--v2-border)] bg-white/80 dark:bg-slate-900/80 text-xs text-[var(--v2-text)]"
                          />
                        </label>
                        <label className="text-[11px] text-[var(--v2-muted)]">
                          To
                          <input
                            type="date"
                            value={draftEnd}
                            max={TODAY_ISO}
                            onChange={(e) => {
                              setDraftEnd(e.target.value);
                              setDateError(null);
                            }}
                            className="mt-1 w-full h-8 px-2 rounded-lg border border-[var(--v2-border)] bg-white/80 dark:bg-slate-900/80 text-xs text-[var(--v2-text)]"
                          />
                        </label>
                      </div>
                      {dateError && (
                        <p className="text-[11px] text-[#DC626B]" role="alert">
                          {dateError}
                        </p>
                      )}
                      <Button size="sm" className="w-full" onClick={handleApplyCustomRange}>
                        Apply custom range
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            )}

            {/* Export CSV ONLY visible in Call Detail section per user requirement #8 */}
            {activeTab === 'call-detail' && (
              <Button variant="outline" onClick={handleExportCsv}>
                <Download className="w-4 h-4" strokeWidth={1.75} />
                <span>Export CSV</span>
              </Button>
            )}
          </div>

          {/* Active Screen Body */}
          <main className="flex-1 pb-4">
            {activeTab === 'overview' && (
              <div className="space-y-4">
                {/* 5 KPI Sparkline Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                  {overviewMetrics.kpis.map((metric, idx) => (
                    <KpiSparklineCard
                      key={metric.id}
                      variant={version}
                      metric={metric}
                      preset={dateSelection.preset}
                      index={idx}
                      compareEnabled={dateSelection.compareEnabled}
                      onInspectMetric={handleInspectMetric}
                    />
                  ))}
                </div>

                {/* Main 8/4 Bento Grid */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
                  <div className="xl:col-span-8 min-w-0 flex flex-col">
                    {version === 'v3' ? (
                      <RecentCallsTable
                        calls={visibleCalls}
                        statusFilter={overviewStatusFilter}
                        languageFilter={overviewLanguageFilter}
                        searchQuery={overviewSearchQuery}
                        onStatusFilterChange={setOverviewStatusFilter}
                        onLanguageFilterChange={setOverviewLanguageFilter}
                        onSearchQueryChange={setOverviewSearchQuery}
                        onSelectCall={handleOpenFullCallDetail}
                        onOpenAllCalls={() => setActiveTab('recent-calls')}
                        hideDuration
                        compact
                        glass
                      />
                    ) : (
                      <VerificationTraceCardV2
                        calls={visibleCalls}
                        filterTab={traceFilterTab}
                        onFilterTabChange={setTraceFilterTab}
                        onInspectCall={handleInspectCall}
                        onOpenRecentCalls={() => setActiveTab('recent-calls')}
                        onOpenFullTrace={handleOpenFullCallDetail}
                      />
                    )}
                  </div>

                  <div className="xl:col-span-4 flex flex-col gap-4">
                    <VerificationPerformanceCardV2
                      variant={version}
                      gaugeRatePct={overviewMetrics.languageStats.gaugeRatePct}
                      confirmedCount={overviewMetrics.languageStats.confirmedCount}
                      attemptCount={overviewMetrics.languageStats.attemptCount}
                      urduPct={overviewMetrics.languageStats.urduPct}
                      englishPct={overviewMetrics.languageStats.englishPct}
                      onOpenAnalytics={() => setActiveTab('analytics')}
                    />

                    <CallsByDayCardV2
                      variant={version}
                      dailyVolume={overviewMetrics.dailyVolume}
                      onOpenCalendar={() => setActiveTab('calendar')}
                      onOpenAnalytics={() => setActiveTab('analytics')}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'recent-calls' && (
              <RecentCallsTable
                calls={visibleCalls}
                statusFilter={recentStatusFilter}
                languageFilter={recentLanguageFilter}
                searchQuery={recentSearchQuery}
                onStatusFilterChange={setRecentStatusFilter}
                onLanguageFilterChange={setRecentLanguageFilter}
                onSearchQueryChange={setRecentSearchQuery}
                onSelectCall={handleOpenFullCallDetail}
                hideDuration={version === 'v3'}
                glass
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarScreen
                slots={clinicSlots}
                selectedDateIso={selectedCalendarDate}
                onSelectedDateChange={onSelectedCalendarDateChange}
                onAddSlot={onAddSlot}
                onUpdateSlot={onUpdateSlot}
                onReleaseSlot={onReleaseSlot}
                onInspectCall={handleOpenFullCallDetail}
              />
            )}

            {activeTab === 'call-detail' && (
              <CallDetailScreen
                calls={CALL_RECORDS}
                selectedCallId={selectedCallId}
                onSelectCall={onSelectCallId}
                onBackToOverview={() => setActiveTab('overview')}
                onOpenInCalendar={(dateIso) => {
                  onSelectedCalendarDateChange(dateIso);
                  setActiveTab('calendar');
                }}
              />
            )}

            {activeTab === 'live-calls' && (
              <LiveCallsScreen
                initialSessions={INITIAL_LIVE_SESSIONS}
                onOpenOverview={() => setActiveTab('overview')}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsScreen
                calls={visibleCalls}
                slots={clinicSlots}
                kpis={overviewMetrics.kpis}
                dailyVolume={overviewMetrics.dailyVolume}
                languageStats={overviewMetrics.languageStats}
                rangeLabel={overviewMetrics.rangeLabel}
                onInspectCall={handleInspectCall}
                onOpenAllCalls={(filters) => {
                  if (filters?.status) setRecentStatusFilter(filters.status);
                  if (filters?.language) setRecentLanguageFilter(filters.language);
                  setActiveTab('recent-calls');
                }}
                onExportCsv={handleExportCsv}
                glass
              />
            )}

            {version !== 'v3' && activeTab === 'settings' && (
              <SettingsScreenV2
                version={version}
                bilingualMode={bilingualMode}
                onBilingualModeChange={onBilingualModeChange}
                darkMode={darkMode}
                onDarkModeChange={onDarkModeChange}
                onSwitchVersion={onSwitchVersion}
              />
            )}
          </main>
          </div>
        </div>
      </div>

      {/* Slide-Over Call Inspection Sheet */}
      <CallInspectSheetV2
        call={inspectCall}
        open={isInspectOpen}
        onOpenChange={setIsInspectOpen}
        onOpenFullCallDetail={handleOpenFullCallDetail}
      />

      {/* Quick Search Modal (⌘K) */}
      <CommandPaletteModal
        isOpen={isCommandOpen}
        onClose={() => onOpenCommandChange(false)}
        calls={visibleCalls}
        onNavigateTab={(tab: MiraTab) =>
          setActiveTab(resolveActiveTabForVersion(tab, version))
        }
        onSelectCall={handleInspectCall}
      />
    </div>
  );
}
