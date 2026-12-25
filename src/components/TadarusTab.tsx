import { useState } from 'react';
import { CheckCircle2, Clock, RotateCcw, Sparkles, X } from 'lucide-react';
import { JUZUK_LIST } from '../data/quranData';
import { TRANSLATIONS, type Lang } from '../i18n/translations';
import type { MemberInfo, RoomInfo, TadarusAction, TadarusJuzuk } from '../types';

type FilterMode = 'all' | 'available' | 'in_progress' | 'completed';

interface TadarusTabProps {
  lang: Lang;
  room: RoomInfo;
  me: MemberInfo;
  tadarus: TadarusJuzuk[];
  busy: boolean;
  onAction: (juzukNumber: number, action: TadarusAction) => Promise<void>;
  onNewRound: () => Promise<void>;
}

export default function TadarusTab({
  lang,
  room,
  me,
  tadarus,
  busy,
  onAction,
  onNewRound,
}: TadarusTabProps) {
  const tt = TRANSLATIONS[lang].tadarus;
  const closeAria = TRANSLATIONS[lang].khatam.closeAria;
  const [filter, setFilter] = useState<FilterMode>('all');
  const [selected, setSelected] = useState<TadarusJuzuk | null>(null);
  const [confirmRound, setConfirmRound] = useState(false);

  const completedCount = tadarus.filter((t) => t.status === 'completed').length;
  const inProgressCount = tadarus.filter((t) => t.status === 'in_progress').length;
  const allDone = completedCount === 30;
  const percent = Math.round((completedCount / 30) * 100);

  const filtered = tadarus.filter((t) => {
    if (filter === 'all') return true;
    return t.status === filter;
  });

  async function runAction(action: TadarusAction) {
    if (!selected) return;
    const j = selected.juzuk_number;
    setSelected(null);
    await onAction(j, action);
  }

  async function handleConfirmNewRound() {
    setConfirmRound(false);
    await onNewRound();
  }

  const selectedMeta = selected
    ? JUZUK_LIST.find((j) => j.number === selected.juzuk_number)
    : null;
  const canManageSelected =
    selected && (selected.claimed_by_member_id === me.id || me.role === 'admin');

  const filterOptions: { id: FilterMode; label: string }[] = [
    { id: 'all', label: tt.filters.all },
    { id: 'available', label: tt.filters.available },
    { id: 'in_progress', label: tt.filters.in_progress },
    { id: 'completed', label: tt.filters.completed },
  ];

  return (
    <div className="space-y-5">
      {/* Frosted Emerald Round Header */}
      <section className="glass-hero rounded-3xl p-5 text-[var(--hero-text)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium text-[#D6E4DD]">{tt.eyebrow}</p>
            <h2 className="font-serif-display text-[28px] leading-tight font-semibold mt-0.5">
              {tt.roundHeading(room.tadarus_round)}
            </h2>
            <p className="text-[13px] text-[#E3ECE7] mt-1">
              {tt.roundProgress(completedCount, inProgressCount)}
            </p>
          </div>
          {(me.role === 'admin' || allDone) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmRound(true)}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/12 hover:bg-white/20 border border-[#D4AE5E]/35 text-[12px] font-semibold text-[#F7F4EC] flex items-center gap-1.5 transition touch-manipulation shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {tt.newRoundBtn}
            </button>
          )}
        </div>

        <div className="mt-4 h-2 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#D4AE5E] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {allDone && (
          <div className="mt-3.5 pt-3 border-t border-white/15 flex items-center gap-2 text-[13px] font-medium text-[#F4E6C1]">
            <Sparkles className="w-4 h-4 shrink-0" />
            {tt.allDoneBanner(room.tadarus_round)}
          </div>
        )}
      </section>

      {/* 4-Column Glass Segmented Filter */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl glass-surface">
        {filterOptions.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`min-h-[40px] px-1 rounded-xl text-[13px] font-semibold transition touch-manipulation truncate ${
              filter === f.id
                ? 'bg-[var(--accent)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* 3-Column 30-Juzuk Glass Grid */}
      {filtered.length === 0 ? (
        <div className="glass-surface rounded-3xl p-8 text-center text-[14px] text-[var(--text-secondary)]">
          {tt.emptyFilter}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2.5">
          {filtered.map((item) => {
            const meta = JUZUK_LIST.find((j) => j.number === item.juzuk_number);
            const isMine = item.claimed_by_member_id === me.id;

            let cardClass = 'glass-surface text-[var(--text-primary)] hover:border-[var(--accent)]/50';
            if (item.status === 'completed') {
              cardClass =
                'glass-surface !bg-[var(--accent-soft)] !border-[var(--accent)]/35 text-[var(--text-primary)]';
            } else if (item.status === 'in_progress' && isMine) {
              cardClass =
                'glass-spotlight text-[var(--text-primary)]';
            }

            return (
              <button
                key={item.id}
                type="button"
                disabled={busy}
                onClick={() => setSelected(item)}
                className={`min-h-[104px] rounded-2xl p-3 flex flex-col justify-between text-left transition active:scale-[0.97] touch-manipulation ${cardClass}`}
              >
                <div className="flex items-start justify-between w-full">
                  <span className="font-serif-display text-[22px] leading-none font-semibold tabular-nums">
                    {item.juzuk_number}
                  </span>
                  {item.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent)]" />
                  ) : item.status === 'in_progress' ? (
                    <Clock className="w-4 h-4 text-[var(--gold)]" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-[var(--border-hairline)] mt-1" />
                  )}
                </div>

                <div className="mt-2">
                  <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 leading-tight">
                    {meta?.surahRange}
                  </p>
                  <p
                    className={`text-[12px] font-semibold mt-1 truncate ${
                      item.status === 'available'
                        ? 'text-[var(--text-secondary)]'
                        : isMine
                          ? 'text-[var(--gold)]'
                          : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.status === 'available'
                      ? tt.statusAvailable
                      : isMine
                        ? tt.statusMine
                        : item.claimed_by_name ?? tt.statusTaken}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Bottom-Sheet Action Dialog */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tadarus-dialog-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
        >
          <div className="w-full max-w-[440px] glass-strong rounded-t-3xl sm:rounded-3xl p-6 safe-bottom shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3
                  id="tadarus-dialog-title"
                  className="font-serif-display text-[24px] font-semibold text-[var(--text-primary)] leading-tight"
                >
                  {tt.juzukTitle(selected.juzuk_number)}
                </h3>
                {selectedMeta && (
                  <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
                    {tt.modalPageRange(
                      selectedMeta.surahRange,
                      selectedMeta.startPage,
                      selectedMeta.endPage
                    )}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                aria-label={closeAria}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-4 text-[14px] text-[var(--text-primary)]">
              <span className="text-[var(--text-secondary)]">{tt.modalStatusLabel} </span>
              <strong>
                {selected.status === 'available'
                  ? tt.modalStatusAvailable
                  : selected.status === 'in_progress'
                    ? tt.modalStatusInProgress(selected.claimed_by_name ?? '')
                    : tt.modalStatusCompleted(selected.claimed_by_name ?? '')}
              </strong>
            </div>

            <div className="space-y-2.5">
              {selected.status === 'available' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction('claim')}
                  className="w-full min-h-[52px] rounded-xl bg-[var(--accent)] text-white font-semibold text-[15px] hover:bg-[var(--accent-hover)]"
                >
                  {tt.claimBtn(selected.juzuk_number)}
                </button>
              )}

              {selected.status === 'in_progress' && canManageSelected && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction('complete')}
                    className="w-full min-h-[52px] rounded-xl bg-[var(--accent)] text-white font-semibold text-[15px] hover:bg-[var(--accent-hover)]"
                  >
                    {tt.completeBtn}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction('release')}
                    className="w-full min-h-[48px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] font-semibold text-[14px]"
                  >
                    {tt.releaseBtn}
                  </button>
                </>
              )}

              {selected.status === 'completed' && canManageSelected && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction('release')}
                  className="w-full min-h-[48px] rounded-xl border border-[var(--gold)]/45 bg-[var(--gold-soft)] text-[var(--text-primary)] font-semibold text-[14px]"
                >
                  {tt.reopenBtn}
                </button>
              )}

              {selected.status !== 'available' && !canManageSelected && (
                <p className="text-[13px] text-center text-[var(--text-secondary)] py-2 leading-relaxed">
                  {tt.ownerOnlyNote}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm New Round Dialog */}
      {confirmRound && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="round-dialog-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
        >
          <div className="w-full max-w-[440px] glass-strong rounded-t-3xl sm:rounded-3xl p-6 safe-bottom shadow-2xl space-y-4">
            <h3
              id="round-dialog-title"
              className="font-serif-display text-[22px] font-semibold text-[var(--text-primary)]"
            >
              {tt.confirmRoundTitle(room.tadarus_round + 1)}
            </h3>
            <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
              {tt.confirmRoundBody(room.tadarus_round + 1)}
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmRound(false)}
                className="flex-1 min-h-[48px] rounded-xl border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-[14px]"
              >
                {tt.cancelBtn}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmNewRound}
                className="flex-1 min-h-[48px] rounded-xl bg-[var(--accent)] text-white font-semibold text-[14px]"
              >
                {tt.confirmRoundBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
