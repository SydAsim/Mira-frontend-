import { useEffect, useState } from 'react';
import {
  LayoutGrid,
  PhoneCall,
  Radio,
  ChartNoAxesCombined,
  Search,
  Calendar,
  Download,
  Menu,
  X,
  ShieldCheck,
  History,
  Sparkles,
} from 'lucide-react';
import type {
  CallLanguage,
  ClinicTimeSlot,
  DateRangeSelection,
  MiraTab,
  VerificationOutcome,
} from '../types/mira';
import {
  CALL_RECORDS,
  CLINIC_USER,
  INITIAL_LIVE_SESSIONS,
} from '../data/miraData';
import { TODAY_ISO } from '../data/calendarData';
import { type SlotEditInput } from '../utils/calendarLogic';
import { computeOverviewMetricsForRange } from '../utils/dateRangeLogic';
import {
  DASHBOARD_PALETTES,
  DEFAULT_PALETTE_SELECTION,
  resolvePaletteCssVars,
  type PaletteSelection,
} from '../utils/paletteLogic';
import type { DashboardVersion } from '../utils/v2DashboardLogic';
import { OverviewScreen } from './OverviewScreen';
import { CalendarScreen } from './CalendarScreen';
import { CallDetailScreen } from './CallDetailScreen';
import { LiveCallsScreen } from './LiveCallsScreen';
import { AnalyticsScreen } from './AnalyticsScreen';
import { CommandPaletteModal } from './CommandPaletteModal';
import { DateRangePicker } from './DateRangePicker';
import { ThemePalettePicker } from './ThemePalettePicker';
import { RecentCallsTable } from './RecentCallsTable';

const PALETTE_STORAGE_KEY = 'mira-dashboard-palette-v1';

function loadInitialPalette(): PaletteSelection {
  try {
    const raw = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    if (!raw) return DEFAULT_PALETTE_SELECTION;
    const parsed = JSON.parse(raw) as Partial<PaletteSelection>;
    const validPreset = DASHBOARD_PALETTES.some((p) => p.id === parsed.presetId);
    if (!validPreset || !parsed.presetId) return DEFAULT_PALETTE_SELECTION;
    return {
      presetId: parsed.presetId,
      customAccentHex:
        typeof parsed.customAccentHex === 'string' ? parsed.customAccentHex : null,
    };
  } catch {
    return DEFAULT_PALETTE_SELECTION;
  }
}

const NAV_ITEMS: Array<{
  id: MiraTab;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'recent-calls', label: 'All calls', icon: History },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'call-detail', label: 'Call detail', icon: PhoneCall },
  { id: 'live-calls', label: 'Live calls', icon: Radio },
  { id: 'analytics', label: 'Analytics', icon: ChartNoAxesCombined },
];

const SCREEN_TITLES: Record<MiraTab, string> = {
  overview: 'Overview',
  'recent-calls': 'All calls',
  calendar: 'Calendar',
  'call-detail': 'Call detail',
  'live-calls': 'Live calls',
  analytics: 'Analytics',
};

function V1WaveformLogo({ compact = false }: { compact?: boolean }) {
  const heights = compact ? [9, 16, 22, 13, 9] : [12, 22, 30, 18, 12];
  return (
    <div
      className={
        compact
          ? 'w-8 h-8 rounded-[10px] bg-[var(--mira-accent-tint)] border border-[var(--mira-accent-soft-border)] flex items-center justify-center gap-[2px] shrink-0'
          : 'w-10 h-10 rounded-[14px] bg-[var(--mira-accent-tint)] border border-[var(--mira-accent-soft-border)] flex items-center justify-center gap-[3px] shrink-0'
      }
      aria-hidden="true"
    >
      {heights.map((h, i) => (
        <span
          key={i}
          className={`${compact ? 'w-[2.5px]' : 'w-[3.5px]'} rounded-full bg-[var(--mira-accent)]`}
          style={{ height: `${h}px` }}
        />
      ))}
    </div>
  );
}

interface DashboardV1Props {
  version?: 'v1' | 'v1.2';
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
  onSwitchVersion: (version: DashboardVersion) => void;
  isCommandOpen: boolean;
  onOpenCommandChange: (open: boolean) => void;
}

export function DashboardV1({
  version = 'v1',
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
  onSwitchVersion,
  isCommandOpen,
  onOpenCommandChange,
}: DashboardV1Props) {
  const isV12 = version === 'v1.2';
  const [activeTab, setActiveTab] = useState<MiraTab>('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [recentStatusFilter, setRecentStatusFilter] = useState<'all' | VerificationOutcome>('all');
  const [recentLanguageFilter, setRecentLanguageFilter] = useState<'all' | CallLanguage>('all');
  const [recentSearchQuery, setRecentSearchQuery] = useState('');
  const [paletteSelection, setPaletteSelection] = useState<PaletteSelection>(
    loadInitialPalette
  );

  const overviewMetrics = computeOverviewMetricsForRange(dateSelection, TODAY_ISO);

  useEffect(() => {
    const cssVars = resolvePaletteCssVars(paletteSelection);
    const rootStyle = document.documentElement.style;
    for (const [key, val] of Object.entries(cssVars)) {
      rootStyle.setProperty(key, val);
    }
    try {
      window.localStorage.setItem(
        PALETTE_STORAGE_KEY,
        JSON.stringify(paletteSelection)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [paletteSelection]);

  const handleSelectCall = (callId: string) => {
    onSelectCallId(callId);
    setActiveTab('call-detail');
  };

  const handleOpenRecentCalls = (filters?: {
    status?: 'all' | VerificationOutcome;
    language?: 'all' | CallLanguage;
  }) => {
    if (filters?.status) setRecentStatusFilter(filters.status);
    if (filters?.language) setRecentLanguageFilter(filters.language);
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

  return (
    <>
      <div className="min-h-screen w-full bg-[var(--mira-shell)] flex flex-col lg:flex-row">
        {/* Desktop Left Rail */}
        <aside
          className="hidden lg:flex lg:w-[228px] shrink-0 flex-col justify-between bg-[var(--mira-surface)] border-r border-[var(--mira-border)] p-4 lg:sticky lg:top-0 lg:h-screen"
          aria-label="Primary navigation"
        >
          <div>
            {/* Brand */}
            <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
              {isV12 ? (
                <V1WaveformLogo />
              ) : (
                <div className="w-8 h-8 rounded-[10px] bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] flex items-center justify-center shrink-0 shadow-[0_2px_10px_rgba(var(--mira-accent-rgb),0.26)]">
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                </div>
              )}
              <div>
                <span
                  className={
                    isV12
                      ? 'text-[19px] font-extrabold tracking-[-0.025em] text-[var(--mira-accent)] whitespace-nowrap block leading-none'
                      : 'text-[17px] font-semibold tracking-tight text-[var(--mira-text)] whitespace-nowrap block leading-none'
                  }
                >
                  MIRA
                </span>
                <span className="text-[11px] font-medium text-[var(--mira-text-muted)] tracking-[0.01em] block mt-0.5">
                  Voice Receptionist
                </span>
              </div>
            </div>

            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-full text-[13px] font-medium transition-all whitespace-nowrap ${
                      active
                        ? 'bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] shadow-[0_2px_8px_rgba(var(--mira-accent-rgb),0.24)]'
                        : 'text-[var(--mira-text-muted)] hover:bg-[var(--mira-surface-muted)] hover:text-[var(--mira-text)]'
                    }`}
                    aria-current={active ? 'page' : undefined}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'recent-calls' && (
                      <span
                        className={`text-[11px] tabular-nums px-1.5 py-0.5 rounded-full ${
                          active
                            ? 'bg-[var(--mira-accent-fg)]/20 text-[var(--mira-accent-fg)]'
                            : 'bg-[var(--mira-surface-muted)] text-[var(--mira-text-muted)]'
                        }`}
                      >
                        {CALL_RECORDS.length}
                      </span>
                    )}
                    {item.id === 'live-calls' && (
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] tabular-nums px-1.5 py-0.5 rounded-full ${
                          active
                            ? 'bg-[var(--mira-accent-fg)]/20 text-[var(--mira-accent-fg)]'
                            : 'bg-[var(--mira-accent-tint)] text-[var(--mira-accent)]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            active ? 'bg-[var(--mira-accent-fg)]' : 'bg-[var(--mira-accent)]'
                          }`}
                          aria-hidden="true"
                        />
                        {INITIAL_LIVE_SESSIONS.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quiet Clinic Context at Rail Bottom */}
          <div className="pt-4 border-t border-[var(--mira-border)] px-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--mira-accent)] shrink-0" aria-hidden="true" />
              <div className="text-[13px] font-medium text-[var(--mira-text)] truncate">
                Shifa Outpatient Clinic
              </div>
            </div>
            <div className="text-[12px] text-[var(--mira-text-muted)] mt-0.5 pl-4">
              Urdu & English Reception
            </div>
          </div>
        </aside>

        {/* Mobile Header Bar */}
        <div className="lg:hidden flex items-center justify-between gap-2 px-4 py-2.5 bg-[var(--mira-surface)] border-b border-[var(--mira-border)]">
          <div className="flex items-center gap-2">
            {isV12 ? (
              <V1WaveformLogo compact />
            ) : (
              <div className="w-7 h-7 rounded-[9px] bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
              </div>
            )}
            <span
              className={
                isV12
                  ? 'text-[17px] font-extrabold tracking-[-0.025em] text-[var(--mira-accent)]'
                  : 'text-[16px] font-semibold text-[var(--mira-text)]'
              }
            >
              MIRA
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex items-center p-0.5 rounded-full bg-[var(--mira-shell)] border border-[var(--mira-border)]"
              role="group"
              aria-label="Switch dashboard version"
            >
              <button
                type="button"
                onClick={() => onSwitchVersion('v1')}
                aria-pressed={version === 'v1'}
                className={`inline-flex items-center h-7 px-2 rounded-full text-[11px] font-medium transition-colors ${
                  version === 'v1'
                    ? 'bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] font-semibold'
                    : 'text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                }`}
              >
                v1
              </button>
              <button
                type="button"
                onClick={() => onSwitchVersion('v1.2')}
                aria-pressed={version === 'v1.2'}
                className={`inline-flex items-center h-7 px-2 rounded-full text-[11px] font-medium transition-colors ${
                  version === 'v1.2'
                    ? 'bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] font-semibold'
                    : 'text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                }`}
              >
                v1.2
              </button>
              <button
                type="button"
                onClick={() => onSwitchVersion('v2')}
                className="inline-flex items-center gap-1 h-7 px-2 rounded-full text-[var(--mira-text-muted)] hover:text-[var(--mira-text)] text-[11px] font-medium"
              >
                <span>v2</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchVersion('v3')}
                className="inline-flex items-center gap-1 h-7 px-2 rounded-full text-[var(--mira-text-muted)] hover:text-[var(--mira-text)] text-[11px] font-medium"
              >
                <span>v3</span>
              </button>
            </div>
            <ThemePalettePicker
              value={paletteSelection}
              onChange={setPaletteSelection}
              compact
            />
            <button
              type="button"
              onClick={() => onOpenCommandChange(true)}
              className="w-9 h-9 rounded-full border border-[var(--mira-border)] bg-[var(--mira-shell)] flex items-center justify-center text-[var(--mira-text)]"
              aria-label="Open quick search"
            >
              <Search className="w-4 h-4" strokeWidth={1.5} />
            </button>
            {!isV12 && (
              <img
                src={CLINIC_USER.avatarUrl}
                alt={CLINIC_USER.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-[var(--mira-border)]"
              />
            )}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              className="w-9 h-9 rounded-full border border-[var(--mira-border)] bg-[var(--mira-shell)] flex items-center justify-center text-[var(--mira-text)]"
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <X className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Nav */}
        {isMobileMenuOpen && (
          <nav
            className="lg:hidden bg-[var(--mira-surface)] border-b border-[var(--mira-border)] px-4 py-3 grid grid-cols-2 gap-2"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-full text-[13px] font-medium ${
                    active
                      ? 'bg-[var(--mira-accent)] text-[var(--mira-accent-fg)]'
                      : 'bg-[var(--mira-shell)] text-[var(--mira-text)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Main Workspace Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Utility Bar */}
          <header className="px-4 sm:px-6 pt-3 lg:pt-4 pb-2 flex flex-col gap-3 lg:gap-4">
            <div className="hidden lg:flex items-center justify-between gap-4">
              {/* Search with keyboard hint badge */}
              <button
                type="button"
                onClick={() => onOpenCommandChange(true)}
                className="flex items-center justify-between gap-6 w-full max-w-[340px] h-10 px-3.5 rounded-full bg-[var(--mira-surface)] border border-[var(--mira-border)] hover:border-[var(--mira-border-strong)] text-[13px] text-[var(--mira-text-muted)] transition-colors"
                aria-label="Search calls and screens (Command K)"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Search className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>Search calls, Urdu names, traces...</span>
                </span>
                <kbd className="px-1.5 py-0.5 rounded-[6px] bg-[var(--mira-surface-muted)] border border-[var(--mira-border)] text-[11px] font-medium text-[var(--mira-text-muted)] shrink-0">
                  ⌘K
                </kbd>
              </button>

              {/* Version Switcher, Palette Switcher & Operator Profile */}
              <div className="flex items-center gap-2.5 ml-auto">
                {exportNotice && (
                  <span
                    className="text-[12px] font-medium text-[var(--mira-accent)] bg-[var(--mira-accent-tint)] px-3 py-1 rounded-full"
                    role="status"
                  >
                    {exportNotice}
                  </span>
                )}

                <div
                  className="inline-flex items-center p-1 rounded-full bg-[var(--mira-surface)] border border-[var(--mira-border)]"
                  role="group"
                  aria-label="Dashboard version switcher"
                >
                  <button
                    type="button"
                    onClick={() => onSwitchVersion('v1')}
                    aria-pressed={version === 'v1'}
                    className={`px-2.5 py-1 rounded-full text-[11.5px] transition-colors ${
                      version === 'v1'
                        ? 'font-semibold bg-[var(--mira-accent)] text-[var(--mira-accent-fg)]'
                        : 'font-medium text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                    }`}
                  >
                    v1 Classic
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchVersion('v1.2')}
                    aria-pressed={version === 'v1.2'}
                    className={`px-2.5 py-1 rounded-full text-[11.5px] transition-colors ${
                      version === 'v1.2'
                        ? 'font-semibold bg-[var(--mira-accent)] text-[var(--mira-accent-fg)]'
                        : 'font-medium text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                    }`}
                  >
                    v1.2
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchVersion('v2')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium text-[var(--mira-text-muted)] hover:text-[var(--mira-text)] transition-colors"
                  >
                    <Sparkles className="w-3 h-3" strokeWidth={1.75} />
                    <span>v2 Glass</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchVersion('v3')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium text-[var(--mira-text-muted)] hover:text-[var(--mira-text)] transition-colors"
                  >
                    <Sparkles className="w-3 h-3" strokeWidth={1.75} />
                    <span>v3 Glass</span>
                  </button>
                </div>

                <ThemePalettePicker
                  value={paletteSelection}
                  onChange={setPaletteSelection}
                />
                {!isV12 && (
                  <div className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full bg-[var(--mira-surface)] border border-[var(--mira-border)]">
                    <img
                      src={CLINIC_USER.avatarUrl}
                      alt={CLINIC_USER.name}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover bg-[var(--mira-accent-tint)]"
                    />
                    <div className="text-left leading-tight">
                      <div className="text-[12px] font-medium text-[var(--mira-text)]">
                        {CLINIC_USER.name}
                      </div>
                      <div className="text-[11px] text-[var(--mira-text-muted)]">
                        {CLINIC_USER.role}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Screen Title + Date Range + Call-detail Export CSV */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2">
              <h1 className="text-[28px] font-normal tracking-[-0.02em] text-[var(--mira-text)] leading-tight">
                {SCREEN_TITLES[activeTab]}
              </h1>

              {(activeTab === 'overview' ||
                activeTab === 'analytics' ||
                activeTab === 'call-detail') && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {(activeTab === 'overview' || activeTab === 'analytics') && (
                    <DateRangePicker
                      value={dateSelection}
                      onChange={onDateSelectionChange}
                    />
                  )}

                  {activeTab === 'call-detail' && (
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[var(--mira-border)] bg-[var(--mira-surface)] hover:bg-[var(--mira-surface-muted)] text-[13px] font-medium text-[var(--mira-text)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Export CSV</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* Screen Body */}
          <main className="px-4 sm:px-6 pb-6 flex-1">
            {activeTab === 'overview' && (
              <OverviewScreen
                kpis={overviewMetrics.kpis}
                dailyVolume={overviewMetrics.dailyVolume}
                languageStats={overviewMetrics.languageStats}
                calls={CALL_RECORDS}
                compareEnabled={dateSelection.compareEnabled}
                datePreset={dateSelection.preset}
                enhancedKpiCards
                onSelectCall={handleSelectCall}
                onNavigateTab={setActiveTab}
                onOpenRecentCalls={handleOpenRecentCalls}
                showRecentCalls={isV12}
                hideRecentCallsDuration={isV12}
              />
            )}

            {activeTab === 'recent-calls' && (
              <RecentCallsTable
                calls={CALL_RECORDS}
                statusFilter={recentStatusFilter}
                languageFilter={recentLanguageFilter}
                searchQuery={recentSearchQuery}
                onStatusFilterChange={setRecentStatusFilter}
                onLanguageFilterChange={setRecentLanguageFilter}
                onSearchQueryChange={setRecentSearchQuery}
                onSelectCall={handleSelectCall}
                hideDuration={isV12}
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
                onInspectCall={handleSelectCall}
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
                calls={CALL_RECORDS}
                slots={clinicSlots}
                kpis={overviewMetrics.kpis}
                dailyVolume={overviewMetrics.dailyVolume}
                languageStats={overviewMetrics.languageStats}
                rangeLabel={overviewMetrics.rangeLabel}
                onInspectCall={handleSelectCall}
                onOpenAllCalls={handleOpenRecentCalls}
                onExportCsv={handleExportCsv}
              />
            )}
          </main>
        </div>
      </div>

      <CommandPaletteModal
        isOpen={isCommandOpen}
        onClose={() => onOpenCommandChange(false)}
        calls={CALL_RECORDS}
        onNavigateTab={setActiveTab}
        onSelectCall={handleSelectCall}
      />
    </>
  );
}
