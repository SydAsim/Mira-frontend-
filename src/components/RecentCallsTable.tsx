import { Fragment, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  RotateCcw,
  AlertTriangle,
  XCircle,
  Search,
  ChevronRight,
} from 'lucide-react';
import type {
  CallLanguage,
  CallRecord,
  VerificationOutcome,
} from '../types/mira';
import { TODAY_ISO } from '../data/calendarData';
import {
  computeCallPeriodCounts,
  computeReceptionistStats,
  filterAndSortCalls,
  filterCallsByPeriod,
  formatCallRecencyLabel,
  getMostRecentCallId,
  getReceptionistCallInfo,
  type CallPeriodFilter,
  type CallSortField,
  type SortDirection,
} from '../utils/miraLogic';

interface RecentCallsTableProps {
  calls: CallRecord[];
  statusFilter: 'all' | VerificationOutcome;
  languageFilter: 'all' | CallLanguage;
  searchQuery: string;
  onStatusFilterChange: (val: 'all' | VerificationOutcome) => void;
  onLanguageFilterChange: (val: 'all' | CallLanguage) => void;
  onSearchQueryChange: (val: string) => void;
  onSelectCall: (callId: string) => void;
  onOpenAllCalls?: () => void;
  hideDuration?: boolean;
  compact?: boolean;
  glass?: boolean;
  showPeriodFilter?: boolean;
}

export function RecentCallsTable({
  calls,
  statusFilter,
  languageFilter,
  searchQuery,
  onStatusFilterChange,
  onLanguageFilterChange,
  onSearchQueryChange,
  onSelectCall,
  onOpenAllCalls,
  hideDuration = false,
  compact = false,
  glass = false,
  showPeriodFilter = !compact,
}: RecentCallsTableProps) {
  const [periodFilter, setPeriodFilter] = useState<CallPeriodFilter>('monthly');
  const [sortField, setSortField] = useState<CallSortField>('time');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const activePeriod: CallPeriodFilter = showPeriodFilter ? periodFilter : 'today';

  const periodCounts = useMemo(
    () => computeCallPeriodCounts(calls, TODAY_ISO),
    [calls]
  );

  const periodScopedCalls = useMemo(
    () => filterCallsByPeriod(calls, activePeriod, TODAY_ISO),
    [calls, activePeriod]
  );

  const periodStats = useMemo(
    () => computeReceptionistStats(periodScopedCalls),
    [periodScopedCalls]
  );

  const sortedAndFiltered = useMemo(
    () =>
      filterAndSortCalls(periodScopedCalls, {
        search: searchQuery,
        status: statusFilter,
        language: languageFilter,
        sortField,
        sortDirection,
      }),
    [periodScopedCalls, searchQuery, statusFilter, languageFilter, sortField, sortDirection]
  );

  const groupedByDate = useMemo(() => {
    const groups: Array<{
      dateIso: string;
      heading: string;
      rows: CallRecord[];
    }> = [];
    const byDate = new Map<string, { heading: string; rows: CallRecord[] }>();

    for (const row of sortedAndFiltered) {
      const existing = byDate.get(row.calendarDateIso);
      if (existing) {
        existing.rows.push(row);
      } else {
        const isToday = row.calendarDateIso === TODAY_ISO;
        const heading = isToday
          ? `Today · ${row.callDayLabel}, ${row.callDateLabel}`
          : `${row.callDayLabel}, ${row.callDateLabel}`;
        const bucket = { heading, rows: [row] };
        byDate.set(row.calendarDateIso, bucket);
        groups.push({ dateIso: row.calendarDateIso, ...bucket });
      }
    }
    groups.sort((a, b) =>
      sortDirection === 'desc'
        ? b.dateIso.localeCompare(a.dateIso)
        : a.dateIso.localeCompare(b.dateIso)
    );
    return groups;
  }, [sortedAndFiltered, sortDirection]);

  const toggleSort = (field: CallSortField) => {
    if (sortField === field) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const periodTabs: Array<{ id: CallPeriodFilter; label: string; count: number }> = [
    { id: 'today', label: 'Today', count: periodCounts.today },
    { id: 'weekly', label: 'Weekly', count: periodCounts.weekly },
    { id: 'monthly', label: 'Monthly', count: periodCounts.monthly },
  ];

  const statusTabs: Array<{ id: 'all' | VerificationOutcome; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'verified', label: 'Confirmed' },
    { id: 'recovered', label: 'Rescheduled' },
    { id: 'failed', label: 'Callback' },
  ];

  const langOptions: Array<'all' | CallLanguage> = ['all', 'Urdu', 'English', 'Bilingual'];

  const cellPad = compact ? 'px-1.5 first:pl-2 last:pr-2' : 'px-3 first:pl-3.5 last:pr-3.5';
  const totalColCount = hideDuration ? 6 : 7;
  const shouldGroupByDate = showPeriodFilter && sortField === 'time';
  const latestOverallId = useMemo(() => getMostRecentCallId(calls), [calls]);
  const latestOverallCall = useMemo(
    () => (latestOverallId ? calls.find((c) => c.id === latestOverallId) ?? null : null),
    [calls, latestOverallId]
  );

  const renderCallRow = (row: CallRecord) => {
    const info = getReceptionistCallInfo(row);
    const isLatestOverall =
      row.id === latestOverallId && sortField === 'time' && sortDirection === 'desc';
    const isTodayCall = row.calendarDateIso === TODAY_ISO;
    const recencyLabel = formatCallRecencyLabel(row, TODAY_ISO);

    return (
      <tr
        key={row.id}
        onClick={() => onSelectCall(row.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectCall(row.id);
          }
        }}
        tabIndex={0}
        role="button"
        aria-label={`Inspect call ${row.id} for ${row.callerName}`}
        className={`group cursor-pointer transition-colors ${
          isLatestOverall
            ? 'bg-[var(--mira-accent-tint)]/22 hover:bg-[var(--mira-accent-tint)]/40'
            : 'hover:bg-[var(--mira-accent-tint)]/35'
        }`}
      >
        <td
          className={`py-3 ${cellPad} align-middle ${
            isLatestOverall ? 'border-l-[3px] border-l-[var(--mira-accent)]' : ''
          }`}
        >
          <div className={compact ? 'min-w-[104px] max-w-[136px]' : 'min-w-[185px] max-w-[250px]'}>
            <div
              className={`font-semibold text-[var(--mira-text)] ${compact ? 'text-[13px]' : 'text-[13.5px]'} ${
                row.callerNameIsUrdu ? 'font-urdu leading-[2.05] py-0.5 text-right' : 'truncate'
              }`}
              dir={row.callerNameIsUrdu ? 'rtl' : 'ltr'}
              title={row.callerName}
            >
              {row.callerName}
            </div>
            <div className={`flex items-center gap-1 text-[var(--mira-text-muted)] tabular-nums mt-0.5 ${compact ? 'text-[10.5px]' : 'text-[11.5px]'}`}>
              {isLatestOverall && (
                <span className="inline-flex items-center px-1.5 py-[1px] rounded-[5px] bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] text-[9px] font-bold uppercase tracking-[0.04em] shrink-0">
                  Latest
                </span>
              )}
              <span className="truncate">
                {row.maskedPhone} · {row.id}
              </span>
            </div>
          </div>
        </td>
        <td className={`py-3 ${cellPad} align-middle`}>
          <span
            className={`inline-flex items-center rounded-[7px] border font-semibold whitespace-nowrap ${
              compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-[11.5px]'
            } ${
              row.language === 'Urdu'
                ? 'bg-[var(--mira-accent-tint)] border-[var(--mira-accent-soft-border)] text-[var(--mira-accent)]'
                : row.language === 'Bilingual'
                  ? 'bg-[var(--mira-warning-tint)] border-[var(--mira-warning-border)] text-[var(--mira-warning)]'
                  : 'bg-[var(--mira-surface-muted)] border-[var(--mira-border-strong)] text-[var(--mira-text)]'
            }`}
          >
            {row.language}
          </span>
        </td>
        <td className={`py-3 ${cellPad} align-middle`}>
          <div className={compact ? 'min-w-[88px] max-w-[116px]' : 'min-w-[155px]'}>
            <div className={`font-semibold text-[var(--mira-text)] ${compact ? 'text-[12.5px] truncate' : 'text-[13px] whitespace-nowrap'}`} title={row.intent}>
              {row.intent}
            </div>
            <div className={`text-[var(--mira-text-muted)] ${compact ? 'text-[11px] truncate' : 'text-[12px] whitespace-nowrap'}`} title={row.clinicDoctor}>
              {row.clinicDoctor}
            </div>
          </div>
        </td>
        <td className={`py-3 ${cellPad} align-middle`}>
          <div className={compact ? 'min-w-[90px] max-w-[116px]' : 'min-w-[145px]'}>
            <div
              className={`font-semibold ${
                info.tone === 'failed'
                  ? 'text-[var(--mira-danger)]'
                  : info.tone === 'recovered'
                    ? 'text-[var(--mira-warning)]'
                    : 'text-[var(--mira-text)]'
              } ${compact ? 'text-[12.5px] truncate' : 'text-[13px] whitespace-nowrap'}`}
              title={row.slotAssigned ?? info.slotPrimary}
            >
              {info.slotPrimary}
            </div>
            <div className={`text-[var(--mira-text-muted)] ${compact ? 'text-[10.5px] truncate' : 'text-[11.5px] whitespace-nowrap'}`} title={info.slotDetail}>
              {info.slotDetail}
            </div>
          </div>
        </td>
        <td className={`py-3 ${cellPad} align-middle`}>
          {info.tone === 'verified' ? (
            <span className={`inline-flex items-center font-semibold text-[var(--mira-accent)] bg-[var(--mira-accent-tint)] border border-[var(--mira-accent-soft-border)] rounded-full whitespace-nowrap ${compact ? 'gap-1 text-[11px] px-2 py-0.5' : 'gap-1.5 text-[12px] px-2.5 py-1'}`}>
              <CheckCircle2 className="w-3 h-3 shrink-0" strokeWidth={2} />
              <span>{info.deskStatusLabel}</span>
            </span>
          ) : info.tone === 'recovered' ? (
            <span className={`inline-flex items-center font-semibold text-[var(--mira-warning)] bg-[var(--mira-warning-tint)] border border-[var(--mira-warning-border)] rounded-full whitespace-nowrap ${compact ? 'gap-1 text-[11px] px-2 py-0.5' : 'gap-1.5 text-[12px] px-2.5 py-1'}`}>
              <RotateCcw className="w-3 h-3 shrink-0" strokeWidth={2} />
              <span>{info.deskStatusLabel}</span>
            </span>
          ) : info.tone === 'cancelled' ? (
            <span className={`inline-flex items-center font-semibold text-sky-700 dark:text-sky-300 bg-sky-500/12 border border-sky-500/30 rounded-full whitespace-nowrap ${compact ? 'gap-1 text-[11px] px-2 py-0.5' : 'gap-1.5 text-[12px] px-2.5 py-1'}`}>
              <XCircle className="w-3 h-3 shrink-0" strokeWidth={2} />
              <span>{info.deskStatusLabel}</span>
            </span>
          ) : (
            <span className={`inline-flex items-center font-semibold text-[var(--mira-danger)] bg-[var(--mira-danger-tint)] border border-[var(--mira-danger-border)] rounded-full whitespace-nowrap ${compact ? 'gap-1 text-[11px] px-2 py-0.5' : 'gap-1.5 text-[12px] px-2.5 py-1'}`}>
              <AlertTriangle className="w-3 h-3 shrink-0" strokeWidth={2} />
              <span>{info.deskStatusLabel}</span>
            </span>
          )}
        </td>
        {!hideDuration && (
          <td className={`py-3 ${cellPad} align-middle`}>
            <span className="text-[13px] font-medium text-[var(--mira-text)] tabular-nums whitespace-nowrap">
              {row.durationLabel}
            </span>
          </td>
        )}
        <td className={`py-3 ${cellPad} align-middle`}>
          <div className={`flex items-center justify-end ${compact ? 'gap-0.5' : 'gap-2'}`}>
            <div className="text-right">
              <div className={`font-semibold text-[var(--mira-text)] tabular-nums whitespace-nowrap ${compact ? 'text-[11.5px]' : 'text-[12.5px]'}`}>
                {row.timeLabel}
              </div>
              <div
                className={`${compact ? 'text-[10.5px]' : 'text-[11px]'} whitespace-nowrap ${
                  isTodayCall
                    ? 'font-semibold text-[var(--mira-accent)]'
                    : 'text-[var(--mira-text-muted)]'
                }`}
              >
                {compact && isTodayCall ? recencyLabel.replace('Today · ', '') : recencyLabel}
              </div>
            </div>
            <ChevronRight
              className={`text-[var(--mira-text-muted)] group-hover:text-[var(--mira-accent)] group-hover:translate-x-0.5 transition-all shrink-0 ${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'}`}
              strokeWidth={1.75}
            />
          </div>
        </td>
      </tr>
    );
  };

  return (
    <section
      className={`${
        glass
          ? 'mira-glass-primary rounded-[24px] p-4 sm:p-5'
          : 'bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5'
      } ${compact ? 'h-full flex flex-col' : ''}`}
      aria-label={showPeriodFilter ? 'All calls' : 'Recent calls'}
    >
      {/* Period Switcher + Receptionist Summary Strip (All calls full screen) */}
      {showPeriodFilter && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--mira-border)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--mira-text-muted)] mr-1">
              <CalendarDays className="w-3.5 h-3.5 text-[var(--mira-accent)]" strokeWidth={1.75} />
              <span>Track period:</span>
            </span>
            <div
              className="inline-flex items-center p-1 rounded-[12px] bg-[var(--mira-surface-muted)] border border-[var(--mira-border)]"
              role="tablist"
              aria-label="Filter calls by Today, Weekly, or Monthly"
            >
              {periodTabs.map((tab) => {
                const active = periodFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPeriodFilter(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold rounded-[9px] transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] shadow-xs'
                        : 'text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] tabular-nums px-1.5 py-0.2 rounded-full ${
                        active
                          ? 'bg-white/20 text-[var(--mira-accent-fg)]'
                          : 'bg-[var(--mira-surface)] text-[var(--mira-text-muted)] border border-[var(--mira-border)]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Receptionist Period Summary Counters */}
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--mira-accent-tint)] border border-[var(--mira-accent-soft-border)] text-[var(--mira-accent)] font-semibold tabular-nums">
              Confirmed: {periodStats.confirmed}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--mira-warning-tint)] border border-[var(--mira-warning-border)] text-[var(--mira-warning)] font-semibold tabular-nums">
              Rescheduled: {periodStats.rescheduled}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/12 border border-sky-500/30 text-sky-700 dark:text-sky-300 font-semibold tabular-nums">
              Cancelled: {periodStats.cancelled}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold tabular-nums ${
                periodStats.needsCallback > 0
                  ? 'bg-[var(--mira-danger-tint)] border-[var(--mira-danger-border)] text-[var(--mira-danger)]'
                  : 'bg-[var(--mira-surface-muted)] border-[var(--mira-border)] text-[var(--mira-text-muted)]'
              }`}
            >
              Needs callback: {periodStats.needsCallback}
            </span>
          </div>
        </div>
      )}

      <div
        className={`flex flex-col gap-3 mb-4 ${
          compact ? '' : 'lg:flex-row lg:items-center justify-between'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[16px] font-semibold text-[var(--mira-text)]">
                {showPeriodFilter
                  ? periodFilter === 'today'
                    ? "Today's calls"
                    : periodFilter === 'weekly'
                      ? 'Weekly call list'
                      : 'Monthly call list'
                  : "Today's recent calls"}
              </h2>
              <span className="text-[11.5px] font-semibold text-[var(--mira-accent)] bg-[var(--mira-accent-tint)] border border-[var(--mira-accent-soft-border)] px-2 py-0.5 rounded-full tabular-nums">
                {!showPeriodFilter ? 'Today · ' : ''}
                {sortedAndFiltered.length} of {periodScopedCalls.length}
              </span>
            </div>
            {!showPeriodFilter && onOpenAllCalls && (
              <button
                type="button"
                onClick={onOpenAllCalls}
                className="text-[12px] font-semibold text-[var(--mira-accent)] hover:underline whitespace-nowrap shrink-0"
              >
                All calls ({calls.length}) →
              </button>
            )}
          </div>
          <p className="text-[12px] text-[var(--mira-text-muted)] mt-0.5">
            {sortField === 'time' && sortDirection === 'desc'
              ? `Newest first · Latest call ${latestOverallCall ? `${formatCallRecencyLabel(latestOverallCall, TODAY_ISO).replace('Today · ', '')} (${latestOverallCall.timeLabel})` : 'at top'}`
              : sortField === 'time'
                ? 'Oldest first — select any call to view transcript & desk action'
                : 'Sorted by desk status — select any call to view transcript & desk action'}
          </p>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2">
          {/* Status filter segmented control */}
          <div
            className="inline-flex items-center p-1 rounded-[12px] bg-[var(--mira-surface-muted)] border border-[var(--mira-border)]"
            role="group"
            aria-label="Filter calls by desk status"
          >
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onStatusFilterChange(tab.id)}
                  className={`px-2.5 py-1.5 text-[12px] font-semibold rounded-[9px] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] shadow-xs'
                      : 'text-[var(--mira-text-muted)] hover:text-[var(--mira-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Language select */}
          <label className="sr-only" htmlFor="calls-lang-filter">
            Filter by language
          </label>
          <select
            id="calls-lang-filter"
            value={languageFilter}
            onChange={(e) => onLanguageFilterChange(e.target.value as 'all' | CallLanguage)}
            className="h-9 px-2.5 rounded-[12px] border border-[var(--mira-border)] bg-[var(--mira-shell)] text-[12px] font-medium text-[var(--mira-text)] focus:bg-[var(--mira-surface)] shrink-0"
          >
            {langOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'all' ? 'All languages' : opt}
              </option>
            ))}
          </select>

          {/* Inline search */}
          <div className={`relative ${compact ? 'flex-1 min-w-[160px]' : 'shrink-0'}`}>
            <Search
              className="w-3.5 h-3.5 text-[var(--mira-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search caller or doctor..."
              aria-label="Filter calls"
              className={`h-9 pl-8 pr-3 rounded-[12px] border border-[var(--mira-border)] bg-[var(--mira-shell)] text-[12px] text-[var(--mira-text)] placeholder-[var(--mira-text-muted)] focus:bg-[var(--mira-surface)] ${
                compact ? 'w-full' : 'w-[180px]'
              }`}
            />
          </div>
        </div>
      </div>

      {sortedAndFiltered.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-[14px] border border-dashed border-[var(--mira-border)] bg-[var(--mira-shell)]">
          <p className="text-[14px] font-medium text-[var(--mira-text)]">
            No calls match the active filters
          </p>
          <p className="text-[13px] text-[var(--mira-text-muted)] mt-1">
            Reset the status, language, or search filter to view calls in this period.
          </p>
          <button
            type="button"
            onClick={() => {
              onStatusFilterChange('all');
              onLanguageFilterChange('all');
              onSearchQueryChange('');
            }}
            className="mt-4 px-4 py-2 rounded-full bg-[var(--mira-accent)] text-[var(--mira-accent-fg)] text-[13px] font-medium hover:bg-[var(--mira-accent-hover)] transition-colors"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className={`bg-[var(--mira-accent-tint)]/45 border-y border-[var(--mira-accent-soft-border)]/70 font-bold uppercase text-[var(--mira-text)] ${
                  compact ? 'text-[10.5px] tracking-[0.03em]' : 'text-[11px] tracking-[0.04em]'
                }`}
              >
                <th className={`py-2.5 ${cellPad} whitespace-nowrap`}>Caller</th>
                <th className={`py-2.5 ${cellPad} whitespace-nowrap`}>Language</th>
                <th className={`py-2.5 ${cellPad} whitespace-nowrap`}>Visit</th>
                <th className={`py-2.5 ${cellPad} whitespace-nowrap`}>Appointment</th>
                <th className={`py-2.5 ${cellPad} whitespace-nowrap`}>
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className={`inline-flex items-center gap-1 uppercase tracking-[0.04em] font-bold transition-colors ${
                      sortField === 'status'
                        ? 'text-[var(--mira-accent)]'
                        : 'text-[var(--mira-text)] hover:text-[var(--mira-accent)]'
                    }`}
                  >
                    <span>Desk status</span>
                    {sortField === 'status' ? (
                      sortDirection === 'desc' ? (
                        <ArrowDown className="w-3 h-3" strokeWidth={2.25} />
                      ) : (
                        <ArrowUp className="w-3 h-3" strokeWidth={2.25} />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-70" strokeWidth={1.75} />
                    )}
                  </button>
                </th>
                {!hideDuration && (
                  <th className={`py-2.5 ${cellPad} whitespace-nowrap`}>
                    <button
                      type="button"
                      onClick={() => toggleSort('duration')}
                      className={`inline-flex items-center gap-1 uppercase tracking-[0.04em] font-bold transition-colors ${
                        sortField === 'duration'
                          ? 'text-[var(--mira-accent)]'
                          : 'text-[var(--mira-text)] hover:text-[var(--mira-accent)]'
                      }`}
                    >
                      <span>Duration</span>
                      {sortField === 'duration' ? (
                        sortDirection === 'desc' ? (
                          <ArrowDown className="w-3 h-3" strokeWidth={2.25} />
                        ) : (
                          <ArrowUp className="w-3 h-3" strokeWidth={2.25} />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-70" strokeWidth={1.75} />
                      )}
                    </button>
                  </th>
                )}
                <th className={`py-2.5 ${cellPad} text-right whitespace-nowrap`}>
                  <button
                    type="button"
                    onClick={() => toggleSort('time')}
                    className={`inline-flex items-center gap-1 ml-auto uppercase tracking-[0.04em] font-bold transition-colors ${
                      sortField === 'time'
                        ? 'text-[var(--mira-accent)]'
                        : 'text-[var(--mira-text)] hover:text-[var(--mira-accent)]'
                    }`}
                  >
                    <span>Time</span>
                    {sortField === 'time' ? (
                      sortDirection === 'desc' ? (
                        <ArrowDown className="w-3 h-3" strokeWidth={2.25} />
                      ) : (
                        <ArrowUp className="w-3 h-3" strokeWidth={2.25} />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-70" strokeWidth={1.75} />
                    )}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--mira-border)]">
              {shouldGroupByDate
                ? groupedByDate.map((group) => {
                    const isTodayGroup = group.dateIso === TODAY_ISO;
                    return (
                      <Fragment key={group.dateIso}>
                        <tr
                          className={
                            isTodayGroup
                              ? 'bg-[var(--mira-accent-tint)]/35'
                              : 'bg-[var(--mira-shell)]/85'
                          }
                        >
                          <td
                            colSpan={totalColCount}
                            className={`px-3.5 py-2 text-[11.5px] font-bold tracking-[0.01em] ${
                              isTodayGroup
                                ? 'text-[var(--mira-accent)]'
                                : 'text-[var(--mira-text)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span>{group.heading}</span>
                              <span
                                className={`tabular-nums font-semibold text-[11px] ${
                                  isTodayGroup
                                    ? 'text-[var(--mira-accent)]'
                                    : 'text-[var(--mira-text-muted)]'
                                }`}
                              >
                                {group.rows.length} {group.rows.length === 1 ? 'call' : 'calls'}
                              </span>
                            </div>
                          </td>
                        </tr>
                        {group.rows.map((row) => renderCallRow(row))}
                      </Fragment>
                    );
                  })
                : sortedAndFiltered.map((row) => renderCallRow(row))}
            </tbody>
          </table>
        </div>
      )}

      {compact && onOpenAllCalls && (
        <div className="mt-auto pt-3 border-t border-[var(--mira-border)] flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <span className="text-[var(--mira-text-muted)]">
            Showing today’s calls only · Sat, Nov 28
          </span>
          <button
            type="button"
            onClick={onOpenAllCalls}
            className="font-semibold text-[var(--mira-accent)] hover:underline whitespace-nowrap"
          >
            View full weekly & monthly list in All calls ({calls.length}) →
          </button>
        </div>
      )}
    </section>
  );
}
