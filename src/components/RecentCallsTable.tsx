import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  RotateCcw,
  AlertTriangle,
  Search,
  ChevronRight,
} from 'lucide-react';
import type { CallLanguage, CallRecord, VerificationOutcome } from '../types/mira';
import {
  filterAndSortCalls,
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
  hideDuration?: boolean;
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
  hideDuration = false,
}: RecentCallsTableProps) {
  const [sortField, setSortField] = useState<CallSortField>('time');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const sortedAndFiltered = useMemo(
    () =>
      filterAndSortCalls(calls, {
        search: searchQuery,
        status: statusFilter,
        language: languageFilter,
        sortField,
        sortDirection,
      }),
    [calls, searchQuery, statusFilter, languageFilter, sortField, sortDirection]
  );

  const toggleSort = (field: CallSortField) => {
    if (sortField === field) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const statusTabs: Array<{ id: 'all' | VerificationOutcome; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'verified', label: 'Verified' },
    { id: 'recovered', label: 'Recovered' },
    { id: 'failed', label: 'Failed' },
  ];

  const langOptions: Array<'all' | CallLanguage> = ['all', 'Urdu', 'English', 'Bilingual'];

  return (
    <section
      className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5"
      aria-label="Recent calls"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[16px] font-medium text-[var(--mira-text)]">Recent calls</h2>
            <span className="text-[11.5px] font-medium text-[var(--mira-text-muted)] bg-[var(--mira-surface-muted)] border border-[var(--mira-border)] px-2 py-0.5 rounded-full tabular-nums">
              {sortedAndFiltered.length} of {calls.length}
            </span>
          </div>
          <p className="text-[12px] text-[var(--mira-text-muted)] mt-0.5">
            Select any call row to inspect its bilingual transcript and clinic booking summary
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status filter segmented control */}
          <div
            className="inline-flex items-center p-1 rounded-[12px] bg-[var(--mira-surface-muted)] border border-[var(--mira-border)]"
            role="group"
            aria-label="Filter calls by verification outcome"
          >
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onStatusFilterChange(tab.id)}
                  className={`px-3 py-1.5 text-[12px] font-medium rounded-[9px] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--mira-surface)] text-[var(--mira-text)] shadow-xs'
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
            className="h-9 px-3 rounded-[12px] border border-[var(--mira-border)] bg-[var(--mira-shell)] text-[12px] font-medium text-[var(--mira-text)] focus:bg-[var(--mira-surface)]"
          >
            {langOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'all' ? 'All languages' : opt}
              </option>
            ))}
          </select>

          {/* Inline search */}
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[var(--mira-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Filter caller or intent..."
              aria-label="Filter recent calls"
              className="h-9 pl-8 pr-3 w-[190px] rounded-[12px] border border-[var(--mira-border)] bg-[var(--mira-shell)] text-[12px] text-[var(--mira-text)] placeholder-[var(--mira-text-muted)] focus:bg-[var(--mira-surface)]"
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
            Reset the status, language, or search filter to view all clinic calls.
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
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--mira-border)] text-[12px] font-medium text-[var(--mira-text-muted)]">
                <th className="py-2.5 px-3 whitespace-nowrap">Caller</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Language</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Intent</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Final state</th>
                <th className="py-2.5 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-[var(--mira-text)] transition-colors"
                  >
                    <span>Verified</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" strokeWidth={1.5} />
                  </button>
                </th>
                {!hideDuration && (
                  <th className="py-2.5 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('duration')}
                      className="inline-flex items-center gap-1 hover:text-[var(--mira-text)] transition-colors"
                    >
                      <span>Duration</span>
                      <ArrowUpDown className="w-3 h-3 opacity-60" strokeWidth={1.5} />
                    </button>
                  </th>
                )}
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('time')}
                    className="inline-flex items-center gap-1 ml-auto hover:text-[var(--mira-text)] transition-colors"
                  >
                    <span>Time</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" strokeWidth={1.5} />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--mira-border)]">
              {sortedAndFiltered.map((row) => (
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
                  className="group hover:bg-[var(--mira-accent-tint)]/30 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-3 align-middle">
                    <div className="min-w-[190px] max-w-[260px]">
                      <div
                        className={`text-[13px] font-medium text-[var(--mira-text)] ${
                          row.callerNameIsUrdu ? 'font-urdu leading-[2.1] py-0.5 text-right' : 'truncate'
                        }`}
                        dir={row.callerNameIsUrdu ? 'rtl' : 'ltr'}
                        title={row.callerName}
                      >
                        {row.callerName}
                      </div>
                      <div className="text-[12px] text-[var(--mira-text-muted)] tabular-nums mt-0.5">
                        {row.maskedPhone} · {row.id}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 align-middle">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-[7px] border text-[11.5px] font-medium whitespace-nowrap ${
                        row.language === 'Urdu'
                          ? 'bg-[var(--mira-accent-tint)]/70 border-[var(--mira-accent-soft-border)] text-[var(--mira-accent)]'
                          : row.language === 'Bilingual'
                            ? 'bg-[var(--mira-warning-tint)]/70 border-[var(--mira-warning-border)]/70 text-[var(--mira-warning)]'
                            : 'bg-[var(--mira-surface-muted)] border-[var(--mira-border)] text-[var(--mira-text)]'
                      }`}
                    >
                      {row.language}
                    </span>
                  </td>
                  <td className="py-3 px-3 align-middle">
                    <div className="min-w-[150px]">
                      <div className="text-[13px] text-[var(--mira-text)] whitespace-nowrap">
                        {row.intent}
                      </div>
                      <div className="text-[12px] text-[var(--mira-text-muted)] whitespace-nowrap">
                        {row.clinicDoctor}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 align-middle">
                    <span className="text-[13px] font-medium text-[var(--mira-text)] whitespace-nowrap">
                      {row.finalState}
                    </span>
                  </td>
                  <td className="py-3 px-3 align-middle">
                    {row.verifiedStatus === 'verified' ? (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--mira-accent)] bg-[var(--mira-accent-tint)] border border-[var(--mira-accent-soft-border)] px-2.5 py-1 rounded-full whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                        <span>{row.verifiedLabel}</span>
                      </span>
                    ) : row.verifiedStatus === 'recovered' ? (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--mira-warning)] bg-[var(--mira-warning-tint)] border border-[var(--mira-warning-border)]/70 px-2.5 py-1 rounded-full whitespace-nowrap">
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                        <span>{row.verifiedLabel}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--mira-danger)] bg-[var(--mira-danger-tint)] border border-[var(--mira-danger-border)]/70 px-2.5 py-1 rounded-full whitespace-nowrap">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                        <span>{row.verifiedLabel}</span>
                      </span>
                    )}
                  </td>
                  {!hideDuration && (
                    <td className="py-3 px-3 align-middle">
                      <span className="text-[13px] text-[var(--mira-text)] tabular-nums whitespace-nowrap">
                        {row.durationLabel}
                      </span>
                    </td>
                  )}
                  <td className="py-3 px-3 align-middle">
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-[13px] text-[var(--mira-text-muted)] tabular-nums whitespace-nowrap">
                        {row.timeLabel}
                      </span>
                      <ChevronRight
                        className="w-4 h-4 text-[var(--mira-text-muted)] group-hover:text-[var(--mira-accent)] group-hover:translate-x-0.5 transition-all"
                        strokeWidth={1.5}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
