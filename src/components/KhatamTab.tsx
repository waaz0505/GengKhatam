import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Download,
  ExternalLink,
  Flame,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  SURAH_LIST,
  TOTAL_MUSHAF_PAGES,
  buildIstiqamahGrid,
  calculatePacing,
  calculateWeekendPlan,
  clampPage,
  estimateReadingMinutes,
  getJuzukFromPage,
  getQuranComPageUrl,
  getSurahFromPage,
  getTodayDateKey,
} from '../data/quranData';
import { TRANSLATIONS, type Lang } from '../i18n/translations';
import { renderMilestoneCard, shareOrDownloadMilestoneCard } from '../lib/milestoneCard';
import type {
  MemberInfo,
  PaceStrategy,
  ReadingSpeed,
  RoomInfo,
  SolatChecklistMap,
  SolatKey,
} from '../types';

interface KhatamTabProps {
  lang: Lang;
  room: RoomInfo;
  me: MemberInfo;
  loggedDates: string[];
  paceStrategy: PaceStrategy;
  readingSpeed: ReadingSpeed;
  busy: boolean;
  onChangePaceStrategy: (strategy: PaceStrategy) => void;
  onSaveProgress: (payload: {
    currentPage: number;
    targetKhatam: number;
    solatChecklist: SolatChecklistMap;
    bookmarkNote: string;
    isUdzur: boolean;
    udzurDays: number;
  }) => Promise<void>;
  onToast: (message: string) => void;
}

const SOLAT_KEYS: SolatKey[] = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak'];

export default function KhatamTab({
  lang,
  room,
  me,
  loggedDates,
  paceStrategy,
  readingSpeed,
  busy,
  onChangePaceStrategy,
  onSaveProgress,
  onToast,
}: KhatamTabProps) {
  const tk = TRANSLATIONS[lang].khatam;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerPage, setPickerPage] = useState(String(me.current_page));
  const [pickerSurah, setPickerSurah] = useState(String(getSurahFromPage(me.current_page).number));
  const [bookmarkDraft, setBookmarkDraft] = useState(me.bookmark_note);
  const [bookmarkDirty, setBookmarkDirty] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setBookmarkDraft(me.bookmark_note);
    setBookmarkDirty(false);
  }, [me.bookmark_note]);

  const todayKey = getTodayDateKey();
  const todaySolat = me.solat_checklist[todayKey] ?? {};
  const currentJuzuk = getJuzukFromPage(me.current_page);
  const currentSurah = getSurahFromPage(me.current_page);

  const pacing = calculatePacing({
    currentPage: me.current_page,
    targetKhatam: me.target_khatam,
    startDate: room.start_date,
    ramadhanDays: room.ramadhan_days,
    isUdzur: me.is_udzur,
    udzurDays: me.udzur_days,
    lang,
  });

  const weekendPlan = calculateWeekendPlan({
    pagesRemaining: pacing.pagesRemaining,
    startDate: room.start_date,
    ramadhanDays: room.ramadhan_days,
    strategy: paceStrategy,
  });

  const istiqamah = buildIstiqamahGrid({
    startDate: room.start_date,
    ramadhanDays: room.ramadhan_days,
    loggedDates,
    solatChecklist: me.solat_checklist,
    isUdzurToday: me.is_udzur,
  });

  const todayTargetPages =
    pacing.status === 'completed' ? 0 : weekendPlan.todayTarget;
  const todayTotalMinutes = estimateReadingMinutes(todayTargetPages, readingSpeed);
  const perSolatPages = todayTargetPages === 0 ? 0 : Math.ceil(todayTargetPages / 5);
  const perSolatMinutes = estimateReadingMinutes(perSolatPages, readingSpeed);
  const isBehind = !pacing.isPreRamadhan && !me.is_udzur && pacing.deltaPages < -4;
  const isAhead = !pacing.isPreRamadhan && !me.is_udzur && pacing.deltaPages >= 10;

  useEffect(() => {
    if (!shareOpen || !canvasRef.current) return;
    renderMilestoneCard(canvasRef.current, {
      roomName: room.room_name,
      memberName: me.display_name,
      currentPage: me.current_page,
      streakDays: istiqamah.currentStreak,
      lang,
    });
  }, [shareOpen, room.room_name, me.display_name, me.current_page, istiqamah.currentStreak, lang]);

  const doneSolatCount = SOLAT_KEYS.filter((k) => Boolean(todaySolat[k])).length;

  async function savePatch(
    patch: Partial<{
      currentPage: number;
      targetKhatam: number;
      solatChecklist: SolatChecklistMap;
      bookmarkNote: string;
      isUdzur: boolean;
      udzurDays: number;
    }>
  ) {
    await onSaveProgress({
      currentPage: patch.currentPage ?? me.current_page,
      targetKhatam: patch.targetKhatam ?? me.target_khatam,
      solatChecklist: patch.solatChecklist ?? me.solat_checklist,
      bookmarkNote: patch.bookmarkNote ?? me.bookmark_note,
      isUdzur: patch.isUdzur ?? me.is_udzur,
      udzurDays: patch.udzurDays ?? me.udzur_days,
    });
  }

  async function adjustPages(delta: number) {
    const nextPage = clampPage(me.current_page + delta);
    if (nextPage === me.current_page) return;
    await savePatch({ currentPage: nextPage });
  }

  async function toggleSolat(key: SolatKey) {
    const wasDone = Boolean(todaySolat[key]);
    const nextToday = { ...todaySolat, [key]: !wasDone };
    const nextMap: SolatChecklistMap = { ...me.solat_checklist, [todayKey]: nextToday };
    const nextPage = clampPage(me.current_page + (wasDone ? -4 : 4));
    await savePatch({ currentPage: nextPage, solatChecklist: nextMap });
  }

  async function handlePickerPageSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = clampPage(Number(pickerPage));
    setPickerOpen(false);
    await savePatch({ currentPage: num });
  }

  async function handlePickerSurahApply() {
    const surah = SURAH_LIST.find((s) => s.number === Number(pickerSurah));
    if (!surah) return;
    setPickerOpen(false);
    await savePatch({ currentPage: surah.startPage });
  }

  async function handleBookmarkSave() {
    await savePatch({ bookmarkNote: bookmarkDraft });
    setBookmarkDirty(false);
  }

  async function handleShareCard() {
    if (!canvasRef.current) return;
    setSharing(true);
    try {
      const outcome = await shareOrDownloadMilestoneCard(
        canvasRef.current,
        `GengKhatam-${me.display_name.replace(/[^a-zA-Z0-9]/g, '')}-ms${me.current_page}.png`,
        `GengKhatam — ${me.display_name}`
      );
      onToast(outcome === 'shared' ? tk.shareCardSharedToast : tk.shareCardSavedToast);
    } catch {
      onToast(tk.shareCardSavedToast);
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Frosted Emerald Hero Progress Card */}
      <section className="glass-hero rounded-3xl p-5 text-[var(--hero-text)]">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-[#E5E0D5]">
            {pacing.isPreRamadhan
              ? tk.daysUntilStart(pacing.daysUntilStart)
              : tk.dayOf(pacing.currentDay, room.ramadhan_days)}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label={tk.shareCardAria}
              className="min-h-[30px] px-2.5 rounded-full text-[11px] font-semibold bg-white/12 hover:bg-white/20 border border-white/20 text-[#F7F4EC] flex items-center gap-1 transition touch-manipulation"
            >
              <Sparkles className="w-3 h-3 text-[#F4E6C1]" />
              {tk.shareCardBtn}
            </button>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[#D4AE5E]/40 bg-white/10 text-[#F4E6C1]">
              {pacing.statusLabel}
            </span>
          </div>
        </div>

        <div className="mt-3.5 flex items-baseline gap-2.5">
          <span className="font-serif-display text-[54px] leading-none font-semibold tracking-tight tabular-nums">
            {me.current_page}
          </span>
          <div className="leading-tight">
            <p className="text-[17px] font-medium text-[#D6E4DD] tabular-nums">
              / {TOTAL_MUSHAF_PAGES}
            </p>
            <p className="text-[12px] text-[#B8CEC2]">{tk.pagesUnit}</p>
          </div>
        </div>

        <p className="mt-2 text-[14px] text-[#F2EFE8] font-medium">
          {me.current_page === 0
            ? tk.notStarted
            : tk.juzukSurah(currentJuzuk, currentSurah.name)}
          {me.target_khatam > 1 ? ` · ${tk.targetMultiplier(me.target_khatam)}` : ''}
        </p>

        <div className="mt-4">
          <div className="flex items-center justify-between text-[12px] text-[#D6E4DD] mb-1.5">
            <span>{tk.progressLabel}</span>
            <span className="font-semibold tabular-nums">{pacing.percentComplete}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#D4AE5E] transition-all duration-300"
              style={{ width: `${pacing.percentComplete}%` }}
            />
          </div>
        </div>
      </section>

      {/* PROMINENT Daily Target & Catch-Up Spotlight Card */}
      <section className="glass-spotlight rounded-3xl p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gold)]">
              {tk.spotlightEyebrow}
            </p>
            {pacing.status === 'completed' ? (
              <div className="mt-1">
                <h2 className="font-serif-display text-[26px] font-semibold text-[var(--text-primary)] leading-tight">
                  {tk.spotlightDoneTitle}
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {tk.spotlightDoneSub}
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="font-serif-display text-[44px] leading-none font-semibold text-[var(--text-primary)] tabular-nums">
                    {todayTargetPages}
                  </span>
                  <span className="text-[15px] font-semibold text-[var(--text-secondary)]">
                    {tk.spotlightUnit}
                  </span>
                </div>
                <p className="text-[13px] text-[var(--text-secondary)] mt-1 font-medium">
                  {tk.spotlightEstimate(todayTotalMinutes, perSolatPages, perSolatMinutes)}
                </p>
              </>
            )}
          </div>
        </div>

        {pacing.status !== 'completed' && (
          <>
            {isBehind && (
              <div className="rounded-2xl bg-[var(--danger-soft)] border border-[var(--danger)]/25 px-3.5 py-2.5 flex items-start gap-2 text-[13px] text-[var(--danger)] font-medium leading-snug">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{tk.spotlightCatchUp(Math.abs(pacing.deltaPages))}</span>
              </div>
            )}
            {isAhead && (
              <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/25 px-3.5 py-2 text-[13px] text-[var(--accent)] font-medium">
                {tk.spotlightAhead}
              </div>
            )}

            <div className="pt-1 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/10">
                <button
                  type="button"
                  onClick={() => onChangePaceStrategy('even')}
                  className={`min-h-[36px] px-2 rounded-lg text-[12px] font-semibold transition touch-manipulation ${
                    paceStrategy === 'even'
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {tk.paceEven}
                </button>
                <button
                  type="button"
                  onClick={() => onChangePaceStrategy('weekend')}
                  className={`min-h-[36px] px-2 rounded-lg text-[12px] font-semibold transition touch-manipulation ${
                    paceStrategy === 'weekend'
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {tk.paceWeekend}
                </button>
              </div>

              <p className="text-[12px] text-[var(--text-secondary)] px-1">
                {paceStrategy === 'weekend'
                  ? tk.paceWeekendSummary(
                      weekendPlan.weekdayTarget,
                      weekendPlan.weekendTarget,
                      weekendPlan.isWeekendToday
                    )
                  : tk.spotlightDaysMeta(pacing.activeDaysRemaining, pacing.pagesRemaining)}
              </p>
            </div>
          </>
        )}
      </section>

      {/* Primary Reading Controls */}
      <section className="space-y-2.5">
        <button
          type="button"
          disabled={busy || me.current_page >= TOTAL_MUSHAF_PAGES}
          onClick={() => adjustPages(4)}
          className="w-full min-h-[60px] px-5 rounded-2xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-45 active:scale-[0.99] transition flex items-center justify-between touch-manipulation shadow-sm"
        >
          <span className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </span>
            <span className="text-left leading-tight">
              <span className="block text-[16px] font-semibold">{tk.primaryBtnTitle}</span>
              <span className="block text-[12px] text-white/80 mt-0.5">{tk.primaryBtnSub}</span>
            </span>
          </span>
          <span className="font-serif-display text-[22px] text-[#F4E6C1] tabular-nums">
            → {clampPage(me.current_page + 4)}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={busy || me.current_page >= TOTAL_MUSHAF_PAGES}
            aria-label={tk.plusOneAria}
            onClick={() => adjustPages(1)}
            className="min-h-[50px] px-3 rounded-2xl glass-surface text-[var(--text-primary)] font-semibold text-[14px] hover:opacity-90 disabled:opacity-45 active:scale-[0.98] transition flex items-center justify-center gap-1.5 touch-manipulation"
          >
            <Plus className="w-4 h-4 text-[var(--accent)]" />
            <span>{tk.plusOneBtn.replace(/^\+\s*/, '')}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setPickerPage(String(me.current_page));
              setPickerSurah(String(currentSurah.number));
              setPickerOpen(true);
            }}
            className="min-h-[50px] px-3 rounded-2xl glass-surface text-[var(--text-primary)] font-semibold text-[14px] hover:opacity-90 disabled:opacity-45 active:scale-[0.98] transition flex items-center justify-center gap-1.5 touch-manipulation"
          >
            <Search className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="truncate">{tk.choosePageBtn}</span>
          </button>
        </div>

        {/* 1-Click Digital Mushaf Jump (Quran.com exact page) */}
        <a
          href={getQuranComPageUrl(me.current_page)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[50px] px-4 rounded-2xl glass-surface flex items-center justify-between gap-3 hover:border-[var(--accent)]/40 transition touch-manipulation"
        >
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
              {tk.quranComBtn(Math.max(1, me.current_page))}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">{tk.quranComSub}</p>
          </div>
          <ExternalLink className="w-4 h-4 text-[var(--accent)] shrink-0" />
        </a>

        {me.current_page > 0 && (
          <div className="flex justify-center pt-0.5">
            <button
              type="button"
              disabled={busy}
              aria-label={tk.undoOneAria}
              onClick={() => adjustPages(-1)}
              className="min-h-[36px] px-3.5 rounded-full glass-control text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition flex items-center gap-1.5 touch-manipulation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {tk.undoOneBtn}
            </button>
          </div>
        )}
      </section>

      {/* 30-Day Istiqamah Consistency Map & Streak */}
      <section className="glass-surface rounded-3xl p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-[19px] font-semibold text-[var(--text-primary)] leading-snug">
              {tk.istiqamahTitle}
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
              {tk.istiqamahSummary(istiqamah.completedDays, istiqamah.days.length)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--gold-soft)] border border-[var(--gold)]/35 text-[var(--gold)] text-[12px] font-semibold shrink-0">
            <Flame className="w-3.5 h-3.5" />
            {tk.istiqamahStreak(istiqamah.currentStreak)}
          </span>
        </div>

        <div className="grid grid-cols-6 gap-1.5">
          {istiqamah.days.map((cell) => {
            let cellStyle = 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border-transparent';
            if (cell.state === 'done') {
              cellStyle = 'bg-[var(--accent)] text-white border-[var(--accent)]';
            } else if (cell.state === 'udzur') {
              cellStyle = 'bg-[var(--udzur-soft)] text-[var(--udzur)] border-[var(--udzur)]/40';
            } else if (cell.state === 'today') {
              cellStyle =
                'bg-[var(--gold-soft)] text-[var(--gold)] border-[var(--gold)] ring-1 ring-[var(--gold)]/40';
            } else if (cell.state === 'missed') {
              cellStyle =
                'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/20';
            }
            return (
              <div
                key={cell.dateKey}
                title={`${cell.dateKey}`}
                className={`h-8 rounded-lg border flex items-center justify-center text-[11px] font-semibold tabular-nums ${cellStyle}`}
              >
                {cell.day}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--accent)]" />
            {tk.legendDone}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--udzur)]" />
            {tk.legendUdzur}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--danger)]/60" />
            {tk.legendMissed}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--bg-subtle)] border border-[var(--border-hairline)]" />
            {tk.legendUpcoming}
          </span>
        </div>
      </section>

      {/* Five Daily Prayers Checklist */}
      <section className="glass-surface rounded-3xl p-5">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="font-serif-display text-[19px] font-semibold text-[var(--text-primary)] leading-snug">
              {tk.solatTitle}
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">{tk.solatSubtitle}</p>
          </div>
          <span className="text-[14px] font-semibold text-[var(--accent)] tabular-nums shrink-0 pt-0.5">
            {doneSolatCount} / 5
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {SOLAT_KEYS.map((key) => {
            const done = Boolean(todaySolat[key]);
            return (
              <button
                key={key}
                type="button"
                disabled={busy}
                aria-pressed={done}
                onClick={() => toggleSolat(key)}
                className={`min-h-[68px] rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition active:scale-[0.96] touch-manipulation ${
                  done
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent)]/50'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center border transition ${
                    done
                      ? 'bg-[#D4AE5E] border-[#D4AE5E] text-[#14231C]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-card)]/70'
                  }`}
                >
                  {done && <Check className="w-3.5 h-3.5" strokeWidth={2.8} />}
                </span>
                <span className="text-[12px] font-medium leading-none">{tk.solatLabels[key]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clean Grouped Rows: Bookmark & Rest Period (Udzur) */}
      <section className="glass-surface rounded-3xl divide-y divide-[var(--border-hairline)] overflow-hidden">
        <div className="p-5">
          <label
            htmlFor="gk-bookmark-input"
            className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)] mb-2.5"
          >
            <Bookmark className="w-4 h-4 text-[var(--accent)]" />
            {tk.bookmarkTitle}
          </label>
          <div className="flex gap-2">
            <input
              id="gk-bookmark-input"
              type="text"
              maxLength={120}
              placeholder={tk.bookmarkPlaceholder}
              value={bookmarkDraft}
              onChange={(e) => {
                setBookmarkDraft(e.target.value);
                setBookmarkDirty(true);
              }}
              className="flex-1 min-w-0 min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
            />
            <button
              type="button"
              disabled={busy || !bookmarkDirty}
              onClick={handleBookmarkSave}
              className="min-h-[48px] px-4 rounded-xl bg-[var(--accent)] text-white text-[13px] font-semibold disabled:opacity-40 transition touch-manipulation shrink-0"
            >
              {tk.saveBtn}
            </button>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--udzur-soft)] text-[var(--udzur)] flex items-center justify-center shrink-0 mt-0.5">
                <Moon className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  {tk.udzurTitle}
                </h3>
                <p className="text-[13px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                  {tk.udzurSubtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={me.is_udzur}
              aria-label={tk.udzurTitle}
              disabled={busy}
              onClick={() => savePatch({ isUdzur: !me.is_udzur })}
              className={`w-[50px] h-[30px] rounded-full p-0.5 transition-colors shrink-0 touch-manipulation ${
                me.is_udzur ? 'bg-[var(--udzur)]' : 'bg-[var(--border-hairline)]'
              }`}
            >
              <span
                className={`block w-[26px] h-[26px] rounded-full bg-white shadow-sm transition-transform ${
                  me.is_udzur ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {(me.is_udzur || me.udzur_days > 0) && (
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-4 py-2.5">
              <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                {tk.udzurDaysLabel}
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={busy || me.udzur_days <= 0}
                  onClick={() => savePatch({ udzurDays: Math.max(0, me.udzur_days - 1) })}
                  className="w-10 h-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-primary)] flex items-center justify-center disabled:opacity-40"
                  aria-label={tk.decUdzurAria}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-7 text-center text-[15px] font-semibold tabular-nums text-[var(--text-primary)]">
                  {me.udzur_days}
                </span>
                <button
                  type="button"
                  disabled={busy || me.udzur_days >= 15}
                  onClick={() => savePatch({ udzurDays: Math.min(15, me.udzur_days + 1) })}
                  className="w-10 h-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-primary)] flex items-center justify-center disabled:opacity-40"
                  aria-label={tk.incUdzurAria}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Page / Surah Picker Dialog */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="picker-dialog-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
        >
          <div className="w-full max-w-[440px] glass-strong rounded-t-3xl sm:rounded-3xl p-6 safe-bottom shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3
                id="picker-dialog-title"
                className="font-serif-display text-[21px] font-semibold text-[var(--text-primary)]"
              >
                {tk.pickerTitle}
              </h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                aria-label={tk.closeAria}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePickerPageSubmit} className="space-y-2.5">
              <label className="block text-[13px] font-semibold text-[var(--text-secondary)]">
                {tk.pickerPageLabel}
              </label>
              <div className="flex gap-2.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={TOTAL_MUSHAF_PAGES}
                  value={pickerPage}
                  onChange={(e) => setPickerPage(e.target.value)}
                  className="flex-1 min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/80 text-[var(--text-primary)] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="min-h-[48px] px-5 rounded-xl bg-[var(--accent)] text-white text-[14px] font-semibold"
                >
                  {tk.pickerApplyBtn}
                </button>
              </div>
              <p className="text-[13px] text-[var(--text-muted)]">
                {tk.pickerPreview(
                  getJuzukFromPage(Number(pickerPage)),
                  getSurahFromPage(Number(pickerPage)).name
                )}
              </p>
            </form>

            <hr className="border-[var(--border-hairline)]" />

            <div className="space-y-2.5">
              <label className="block text-[13px] font-semibold text-[var(--text-secondary)]">
                {tk.pickerSurahLabel}
              </label>
              <div className="flex gap-2.5">
                <select
                  value={pickerSurah}
                  onChange={(e) => setPickerSurah(e.target.value)}
                  className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/80 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
                >
                  {SURAH_LIST.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. {s.name} ({s.startPage})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handlePickerSurahApply}
                  className="min-h-[48px] px-5 rounded-xl border border-[var(--gold)]/45 bg-[var(--gold-soft)] text-[var(--text-primary)] text-[14px] font-semibold"
                >
                  {tk.pickerGoBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shareable Milestone Card PNG Dialog */}
      {shareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="milestone-dialog-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <div className="w-full max-w-[400px] glass-strong rounded-t-3xl sm:rounded-3xl p-5 safe-bottom shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3
                id="milestone-dialog-title"
                className="font-serif-display text-[21px] font-semibold text-[var(--text-primary)]"
              >
                {tk.shareCardTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                aria-label={tk.closeAria}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#D4AE5E]/35 shadow-lg bg-[#09261D]">
              <canvas ref={canvasRef} className="w-full h-auto block" />
            </div>

            <button
              type="button"
              disabled={sharing}
              onClick={handleShareCard}
              className="w-full min-h-[50px] rounded-2xl bg-[var(--accent)] text-white font-semibold text-[14px] flex items-center justify-center gap-2 hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {tk.shareCardDownload}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
