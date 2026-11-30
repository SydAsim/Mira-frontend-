import { useEffect, useState } from 'react';
import { PhoneOff, RotateCcw, Radio, CheckCircle2 } from 'lucide-react';
import type { LiveSession } from '../types/mira';
import { formatDuration } from '../utils/miraLogic';
import { VerificationTraceStrip } from './VerificationTraceStrip';

interface LiveCallsScreenProps {
  initialSessions: LiveSession[];
  onOpenOverview: () => void;
}

export function LiveCallsScreen({
  initialSessions,
  onOpenOverview,
}: LiveCallsScreenProps) {
  const [sessions, setSessions] = useState<LiveSession[]>(initialSessions);

  // Tick elapsed seconds and gently animate waveform bars for active live sessions
  useEffect(() => {
    if (sessions.length === 0) return;
    const interval = window.setInterval(() => {
      setSessions((prev) =>
        prev.map((s) => ({
          ...s,
          elapsedSec: s.elapsedSec + 1,
          audioLevels: s.audioLevels.map((_, idx) => {
            const seed = ((s.elapsedSec + idx * 3) % 10) / 10;
            return Number((0.25 + seed * 0.7).toFixed(2));
          }),
        }))
      );
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sessions.length]);

  const handleEndSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5">
        <div>
          <h2 className="text-[16px] font-medium text-[var(--mira-text)]">
            Active LiveKit voice sessions
          </h2>
          <p className="text-[12px] text-[var(--mira-text-muted)] mt-0.5 tabular-nums">
            {sessions.length === 0
              ? '0 active calls · All lines idle'
              : `${sessions.length} active bilingual clinic lines · Hatched stages awaiting post-condition check`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {sessions.length > 0 ? (
            <button
              type="button"
              onClick={() => setSessions([])}
              className="px-3.5 py-2 rounded-full border border-[var(--mira-border)] bg-[var(--mira-surface)] hover:bg-[var(--mira-surface-muted)] text-[13px] font-medium text-[var(--mira-text)] transition-colors whitespace-nowrap"
            >
              Simulate all lines idle
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSessions(initialSessions)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--mira-accent)] hover:bg-[var(--mira-accent-hover)] text-[var(--mira-accent-fg)] text-[13px] font-medium transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Restore demo live calls</span>
            </button>
          )}
        </div>
      </div>

      {sessions.length === 0 ? (
        <section
          className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] py-16 px-6 text-center"
          aria-label="No live calls"
        >
          <div className="w-12 h-12 rounded-full bg-[var(--mira-surface-muted)] border border-[var(--mira-border)] flex items-center justify-center mx-auto text-[var(--mira-accent)]">
            <Radio className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <h3 className="mt-4 text-[18px] font-medium text-[var(--mira-text)]">No live calls</h3>
          <p className="mt-1.5 text-[13px] text-[var(--mira-text-muted)] max-w-md mx-auto">
            All inbound Urdu and English clinic lines are currently idle. New LiveKit voice
            sessions appear here with real-time state-machine progress as callers connect.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setSessions(initialSessions)}
              className="px-4 py-2 rounded-full bg-[var(--mira-accent)] hover:bg-[var(--mira-accent-hover)] text-[var(--mira-accent-fg)] text-[13px] font-medium transition-colors"
            >
              Restore demo sessions
            </button>
            <button
              type="button"
              onClick={onOpenOverview}
              className="px-4 py-2 rounded-full border border-[var(--mira-border)] bg-[var(--mira-surface)] hover:bg-[var(--mira-surface-muted)] text-[var(--mira-text)] text-[13px] font-medium transition-colors"
            >
              Back to Overview
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {sessions.map((session) => (
            <article
              key={session.id}
              className="bg-[var(--mira-surface)] rounded-[20px] border border-[var(--mira-border)] shadow-[var(--mira-shadow-card)] p-5 space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 font-mono-code text-[12px] font-medium text-[var(--mira-accent)] bg-[var(--mira-accent-tint)] border border-[var(--mira-accent-soft-border)] px-2.5 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--mira-accent)] animate-pulse" aria-hidden="true" />
                      <span>{session.id}</span>
                    </span>
                    <h3
                      className={`text-[16px] font-medium text-[var(--mira-text)] ${
                        session.callerNameIsUrdu ? 'font-urdu leading-[1.9]' : ''
                      }`}
                      dir={session.callerNameIsUrdu ? 'rtl' : 'ltr'}
                    >
                      {session.callerName}
                    </h3>
                    <span className="text-[12px] text-[var(--mira-text-muted)] tabular-nums">
                      {session.maskedPhone} · {session.language} · {session.intent}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {/* LiveKit style multi-bar audio visualizer */}
                  <div
                    className="flex items-center gap-0.5 h-7 px-2.5 rounded-full bg-[var(--mira-surface-muted)] border border-[var(--mira-border)]"
                    aria-label="Live audio stream levels"
                  >
                    {session.audioLevels.map((lvl, idx) => (
                      <span
                        key={idx}
                        className="w-1 rounded-full bg-[var(--mira-accent)] transition-all duration-300"
                        style={{ height: `${Math.max(4, Math.round(lvl * 20))}px` }}
                      />
                    ))}
                  </div>

                  <span className="text-[13px] font-medium text-[var(--mira-text)] tabular-nums">
                    {formatDuration(session.elapsedSec)}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleEndSession(session.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--mira-border)] bg-[var(--mira-surface)] hover:bg-[var(--mira-danger-tint)] hover:border-[var(--mira-danger-border)] hover:text-[var(--mira-danger)] text-[12px] font-medium text-[var(--mira-text)] transition-colors whitespace-nowrap"
                  >
                    <PhoneOff className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Complete & close</span>
                  </button>
                </div>
              </div>

              <VerificationTraceStrip steps={session.steps} />

              <div className="rounded-[12px] bg-[var(--mira-shell)] border border-[var(--mira-border)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p
                  className={
                    session.lastUtteranceIsUrdu
                      ? 'font-urdu text-[15px] text-[var(--mira-text)] text-right leading-[2.1]'
                      : 'text-[13px] text-[var(--mira-text)]'
                  }
                  dir={session.lastUtteranceIsUrdu ? 'rtl' : 'ltr'}
                >
                  {session.lastUtterance}
                </p>
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--mira-text-muted)] shrink-0 whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--mira-accent)]" strokeWidth={1.5} />
                  <span>Current stage: {session.currentStage}</span>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
