import { useState } from 'react';
import { BookOpen, CheckCircle2, Clock, RotateCcw, Sparkles, X } from 'lucide-react';
import { JUZUK_LIST, getQuranComPageUrl } from '../data/quranData';
import { TRANSLATIONS, type Lang } from '../i18n/translations';
import { handleExternalLinkClick } from '../lib/externalLink';
import type { MemberInfo, RoomInfo, TadarusAction, TadarusJuzuk } from '../types';
import { RubElHizbIcon } from './IslamicIcons';
import ModalPortal from './ModalPortal';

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

  const filtered = tadarus.filter((t) => (filter === 'all' ? true : t.status === filter));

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
    <div className="space-y-4">
      {/* Compact Hero Round Header */}
      <section className="mushaf-hero rounded-[28px] p-5 text-[var(--hero-text)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-[#DFB868]/35 flex items-center justify-center shrink-0">
              <RubElHizbIcon className="w-5 h-5 text-[#F4E4BE]" />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[var(--hero-muted)]">{tt.eyebrow}</p>
              <h2 className="font-serif-display text-[26px] leading-tight font-semibold">
                {tt.roundHeading(room.tadarus_round)}
              </h2>
            </div>
          </div>
          {(me.role === 'admin' || allDone) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmRound(true)}
              className="min-h-[38px] px-3 rounded-xl bg-white/12 hover:bg-white/20 border border-[#DFB868]/35 text-[12px] font-semibold text-[#F4E4BE] flex items-center gap-1.5 transition shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {tt.newRoundBtn}
            </button>
          )}
        </div>

        <p className="text-[13px] text-[var(--hero-muted)] mt-3">
          {tt.roundProgress(completedCount, inProgressCount)}
        </p>

        <div className="mt-2.5 h-2 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#DFB868] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {allDone && (
          <div className="mt-3 pt-3 border-t border-white/15 flex items-center gap-2 text-[13px] font-medium text-[#F4E4BE]">
            <Sparkles className="w-4 h-4 shrink-0" />
            {tt.allDoneBanner(room.tadarus_round)}
          </div>
        )}
      </section>

      {/* 4-Column Segmented Filter */}
      <div className="mushaf-card grid grid-cols-4 gap-1 p-1 rounded-2xl">
        {filterOptions.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`min-h-[40px] px-1 rounded-xl text-[13px] font-semibold transition touch-manipulation truncate ${
              filter === f.id
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* 3-Column 30-Juzuk Grid */}
      {filtered.length === 0 ? (
        <div className="mushaf-card rounded-3xl p-8 text-center text-[14px] text-[var(--text-secondary)]">
          {tt.emptyFilter}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2.5">
          {filtered.map((item) => {
            const meta = JUZUK_LIST.find((j) => j.number === item.juzuk_number);
            const isMine = item.claimed_by_member_id === me.id;

            let cardStyle =
              'mushaf-card text-[var(--text-primary)] hover:border-[var(--accent)]/50';
            if (item.status === 'completed') {
              cardStyle =
                'bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--text-primary)]';
            } else if (item.status === 'in_progress' && isMine) {
              cardStyle =
                'bg-[var(--gold-soft)] border border-[var(--gold-border)] text-[var(--text-primary)]';
            } else if (item.status === 'in_progress') {
              cardStyle =
                'bg-[var(--bg-surface-soft)] border border-[var(--border)] text-[var(--text-primary)]';
            }

            return (
              <button
                key={item.id}
                type="button"
                disabled={busy}
                onClick={() => setSelected(item)}
                className={`min-h-[100px] rounded-2xl p-3 flex flex-col justify-between text-left transition active:scale-[0.97] touch-manipulation ${cardStyle}`}
              >
                <div className="flex items-start justify-between w-full">
                  <span className="font-serif-display text-[23px] leading-none font-semibold tabular-nums">
                    {item.juzuk_number}
                  </span>
                  {item.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent)]" />
                  ) : item.status === 'in_progress' ? (
                    <Clock className="w-4 h-4 text-[var(--gold)]" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-[var(--border-strong)] mt-1" />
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
        <ModalPortal onClose={() => setSelected(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tadarus-dialog-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelected(null);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
          <div className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3
                  id="tadarus-dialog-title"
                  className="font-serif-display text-[24px] font-semibold leading-tight"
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
                aria-label={closeAria}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-surface-soft)] text-[var(--text-secondary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[var(--bg-input)] border border-[var(--border)] p-4 text-[14px]">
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
              {selectedMeta && (() => {
                const mushafUrl = getQuranComPageUrl(selectedMeta.startPage);
                return (
                  <a
                    href={mushafUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleExternalLinkClick(e, mushafUrl)}
                    className="w-full min-h-[48px] rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--text-primary)] font-semibold text-[14px] flex items-center justify-center gap-2 hover:opacity-95 transition"
                  >
                    <BookOpen className="w-4 h-4 text-[var(--gold)]" />
                    {tt.openMushafBtn(selectedMeta.startPage)}
                  </a>
                );
              })()}

              {selected.status === 'available' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction('claim')}
                  className="w-full min-h-[52px] rounded-xl bg-[var(--accent)] text-white font-semibold text-[15px]"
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
                    className="w-full min-h-[52px] rounded-xl bg-[var(--accent)] text-white font-semibold text-[15px]"
                  >
                    {tt.completeBtn}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction('release')}
                    className="w-full min-h-[48px] rounded-xl border border-[var(--border)] bg-[var(--bg-surface-soft)] font-semibold text-[14px]"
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
                  className="w-full min-h-[48px] rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] font-semibold text-[14px]"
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
        </ModalPortal>
      )}

      {/* Confirm New Round Dialog */}
      {confirmRound && (
        <ModalPortal onClose={() => setConfirmRound(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="round-dialog-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmRound(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
          <div className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-4">
            <h3 id="round-dialog-title" className="font-serif-display text-[22px] font-semibold">
              {tt.confirmRoundTitle(room.tadarus_round + 1)}
            </h3>
            <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
              {tt.confirmRoundBody(room.tadarus_round + 1)}
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmRound(false)}
                className="flex-1 min-h-[48px] rounded-xl border border-[var(--border)] font-semibold text-[14px]"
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
        </ModalPortal>
      )}
    </div>
  );
}
