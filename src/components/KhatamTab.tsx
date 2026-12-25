import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  Flame,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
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
import { TRANSLATIONS, loadGuideSeen, saveGuideSeen, type Lang } from '../i18n/translations';
import { handleExternalLinkClick } from '../lib/externalLink';
import { renderMilestoneCard, shareOrDownloadMilestoneCard } from '../lib/milestoneCard';
import type {
  MemberInfo,
  PaceStrategy,
  ReadingSpeed,
  RoomInfo,
  SolatChecklistMap,
  SolatKey,
} from '../types';
import { MihrabArchPattern } from './IslamicIcons';
import ModalPortal from './ModalPortal';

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
  const t = TRANSLATIONS[lang];
  const tk = t.khatam;

  const [guideVisible, setGuideVisible] = useState(() => !loadGuideSeen());
  const [planOpen, setPlanOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [istiqamahOpen, setIstiqamahOpen] = useState(false);
  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharing, setSharing] = useState(false);

  const [pickerPage, setPickerPage] = useState(String(me.current_page));
  const [pickerSurah, setPickerSurah] = useState(String(getSurahFromPage(me.current_page).number));
  const [bookmarkDraft, setBookmarkDraft] = useState(me.bookmark_note);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setBookmarkDraft(me.bookmark_note);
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

  const todayTargetPages = pacing.status === 'completed' ? 0 : weekendPlan.todayTarget;
  const todayTotalMinutes = estimateReadingMinutes(todayTargetPages, readingSpeed);
  const perSolatPages = todayTargetPages === 0 ? 0 : Math.ceil(todayTargetPages / 5);
  const perSolatMinutes = estimateReadingMinutes(perSolatPages, readingSpeed);
  const isBehind = !pacing.isPreRamadhan && !me.is_udzur && pacing.deltaPages < -4;
  const isAhead = !pacing.isPreRamadhan && !me.is_udzur && pacing.deltaPages >= 10;
  const doneSolatCount = SOLAT_KEYS.filter((k) => Boolean(todaySolat[k])).length;
  const mushafUrl = getQuranComPageUrl(me.current_page);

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

  function dismissGuide() {
    saveGuideSeen();
    setGuideVisible(false);
  }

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
    const trimmed = pickerPage.trim();
    if (trimmed === '') return;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return;
    const num = clampPage(parsed);
    setPickerOpen(false);
    await savePatch({ currentPage: num });
  }

  async function handlePickerSurahApply() {
    const surah = SURAH_LIST.find((s) => s.number === Number(pickerSurah));
    if (!surah) return;
    setPickerOpen(false);
    await savePatch({ currentPage: surah.startPage });
  }

  async function handleBookmarkSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBookmarkOpen(false);
    await savePatch({ bookmarkNote: bookmarkDraft });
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
      {/* First-Time 3-Step Guide (Dismissible once) */}
      {guideVisible && (
        <section className="mushaf-card rounded-3xl p-4 space-y-2.5 border-[var(--gold-border)] bg-[var(--gold-soft)]">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-[var(--gold)] uppercase tracking-wider">
              {t.guide.title}
            </h2>
            <button
              type="button"
              onClick={dismissGuide}
              className="px-2.5 py-1 rounded-full bg-[var(--bg-surface)] text-[12px] font-semibold text-[var(--text-primary)] border border-[var(--border)]"
            >
              {t.guide.dismiss}
            </button>
          </div>
          <ol className="space-y-1 text-[13px] text-[var(--text-primary)] leading-snug">
            <li><strong>1.</strong> {t.guide.step1}</li>
            <li><strong>2.</strong> {t.guide.step2}</li>
            <li><strong>3.</strong> {t.guide.step3}</li>
          </ol>
        </section>
      )}

      {/* BLOCK 1: Unified Mushaf Hero Card + Integrated Target Strip */}
      <section className="mushaf-hero rounded-[28px] p-5 text-[var(--hero-text)] relative overflow-hidden">
        <MihrabArchPattern className="w-[210px] h-[165px] text-[#DFB868] opacity-[0.12] absolute -right-8 -top-3" />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-[var(--hero-muted)]">
              {pacing.isPreRamadhan
                ? tk.daysUntilStart(pacing.daysUntilStart)
                : tk.dayOf(pacing.currentDay, room.ramadhan_days)}
            </p>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[#DFB868]/40 bg-white/10 text-[#F4E4BE]">
              {pacing.statusLabel}
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="font-serif-display text-[56px] leading-none font-semibold tracking-tight tabular-nums">
              {me.current_page}
            </span>
            <div className="leading-tight">
              <p className="text-[17px] font-medium text-[var(--hero-muted)] tabular-nums">
                / {TOTAL_MUSHAF_PAGES}
              </p>
              <p className="text-[12px] text-[var(--hero-muted)]/80">{tk.pagesUnit}</p>
            </div>
          </div>

          <p className="mt-1.5 text-[14px] text-[#F5F1E8] font-medium">
            {me.current_page === 0
              ? tk.notStarted
              : tk.juzukSurah(currentJuzuk, currentSurah.name)}
            {me.target_khatam > 1 ? ` · ${tk.targetMultiplier(me.target_khatam)}` : ''}
          </p>

          <div className="mt-4">
            <div className="flex items-center justify-between text-[12px] text-[var(--hero-muted)] mb-1.5">
              <span>{tk.progressLabel}</span>
              <span className="font-semibold tabular-nums">{pacing.percentComplete}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#DFB868] transition-all duration-300"
                style={{ width: `${pacing.percentComplete}%` }}
              />
            </div>
          </div>

          {/* Integrated Gold Target Strip */}
          <button
            type="button"
            onClick={() => setPlanOpen(true)}
            className="mt-4 w-full rounded-2xl bg-black/18 hover:bg-black/25 border border-[#DFB868]/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition touch-manipulation"
          >
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[#F4E4BE]">
                {tk.todayStripLabel}
                {isBehind ? ` · -${Math.abs(pacing.deltaPages)}` : ''}
              </p>
              <p className="text-[14px] font-semibold text-white truncate mt-0.5 tabular-nums">
                {pacing.status === 'completed'
                  ? tk.todayStripDone
                  : tk.todayStripValue(todayTargetPages, todayTotalMinutes)}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-white/12 text-[12px] font-semibold text-[#F4E4BE] flex items-center gap-1 shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {tk.planBtn}
            </span>
          </button>
        </div>
      </section>

      {/* BLOCK 2: Primary Reading Button + 4-Icon Quick Dock */}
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
          <span className="font-serif-display text-[22px] text-[#F4E4BE] tabular-nums">
            → {clampPage(me.current_page + 4)}
          </span>
        </button>

        {/* Clean 4-Icon Quick Dock */}
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            disabled={busy || me.current_page >= TOTAL_MUSHAF_PAGES}
            aria-label={tk.plusOneAria}
            onClick={() => adjustPages(1)}
            className="mushaf-card min-h-[62px] rounded-2xl flex flex-col items-center justify-center gap-1 text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-45 active:scale-[0.97] transition touch-manipulation"
          >
            <Plus className="w-4 h-4 text-[var(--accent)]" />
            <span className="text-[12px] font-semibold">{tk.dockPlusOne}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setPickerPage(String(me.current_page));
              setPickerSurah(String(currentSurah.number));
              setPickerOpen(true);
            }}
            className="mushaf-card min-h-[62px] rounded-2xl flex flex-col items-center justify-center gap-1 text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-45 active:scale-[0.97] transition touch-manipulation"
          >
            <Search className="w-4 h-4 text-[var(--accent)]" />
            <span className="text-[12px] font-semibold">{tk.dockSurah}</span>
          </button>

          <a
            href={mushafUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => handleExternalLinkClick(e, mushafUrl)}
            className="mushaf-card min-h-[62px] rounded-2xl flex flex-col items-center justify-center gap-1 text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] active:scale-[0.97] transition touch-manipulation"
          >
            <BookOpen className="w-4 h-4 text-[var(--accent)]" />
            <span className="text-[12px] font-semibold">{tk.dockMushaf}</span>
          </a>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="mushaf-card min-h-[62px] rounded-2xl flex flex-col items-center justify-center gap-1 text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] active:scale-[0.97] transition touch-manipulation"
          >
            <Share2 className="w-4 h-4 text-[var(--gold)]" />
            <span className="text-[12px] font-semibold">{tk.dockShare}</span>
          </button>
        </div>
      </section>

      {/* BLOCK 3: 5 Daily Prayers Checklist */}
      <section className="mushaf-card rounded-3xl p-5">
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div>
            <h2 className="font-serif-display text-[19px] font-semibold text-[var(--text-primary)] leading-snug">
              {tk.solatTitle}
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">{tk.solatSubtitle}</p>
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
                className={`min-h-[64px] rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition active:scale-[0.96] touch-manipulation ${
                  done
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[var(--bg-input)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)]/50'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center border transition ${
                    done
                      ? 'bg-[#DFB868] border-[#DFB868] text-[#142422]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                  }`}
                >
                  {done && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
                <span className="text-[11px] font-medium leading-none">{tk.solatLabels[key]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact 3-Row Tools Card (Progressive Disclosure) */}
      <section className="mushaf-card rounded-3xl divide-y divide-[var(--border)] overflow-hidden">
        {/* Row 1: 30-Day Istiqamah Map */}
        <button
          type="button"
          onClick={() => setIstiqamahOpen(true)}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-surface-soft)] transition touch-manipulation"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--gold-soft)] text-[var(--gold)] flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </span>
            <span className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
              {tk.rowIstiqamah}
            </span>
          </span>
          <span className="flex items-center gap-1 text-[13px] font-semibold text-[var(--gold)] shrink-0">
            {tk.rowIstiqamahValue(istiqamah.currentStreak)}
            <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
          </span>
        </button>

        {/* Row 2: Last Bookmark */}
        <button
          type="button"
          onClick={() => {
            setBookmarkDraft(me.bookmark_note);
            setBookmarkOpen(true);
          }}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-surface-soft)] transition touch-manipulation"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Bookmark className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold text-[var(--text-primary)]">
                {tk.rowBookmark}
              </span>
              {me.bookmark_note && (
                <span className="block text-[12px] text-[var(--text-secondary)] truncate">
                  {me.bookmark_note}
                </span>
              )}
            </span>
          </span>
          <span className="flex items-center gap-1 text-[13px] font-medium text-[var(--text-muted)] shrink-0">
            {!me.bookmark_note && tk.rowBookmarkEmpty}
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>

        {/* Row 3: Rest Period (Udzur) */}
        <div className="px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[var(--udzur-soft)] text-[var(--udzur)] flex items-center justify-center shrink-0">
                <Moon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                  {tk.udzurTitle}
                </p>
                <p className="text-[12px] text-[var(--text-muted)] truncate">{tk.udzurSubtitle}</p>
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
                me.is_udzur ? 'bg-[var(--udzur)]' : 'bg-[var(--border-strong)]'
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
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-[var(--bg-input)] border border-[var(--border)] px-3.5 py-2">
              <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                {tk.udzurDaysLabel}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy || me.udzur_days <= 0}
                  onClick={() => savePatch({ udzurDays: Math.max(0, me.udzur_days - 1) })}
                  className="w-9 h-9 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] flex items-center justify-center disabled:opacity-40"
                  aria-label={tk.decUdzurAria}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-7 text-center text-[15px] font-semibold tabular-nums">
                  {me.udzur_days}
                </span>
                <button
                  type="button"
                  disabled={busy || me.udzur_days >= 15}
                  onClick={() => savePatch({ udzurDays: Math.min(15, me.udzur_days + 1) })}
                  className="w-9 h-9 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] flex items-center justify-center disabled:opacity-40"
                  aria-label={tk.incUdzurAria}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SHEET 1: Reading Plan & Catch-Up */}
      {planOpen && (
        <ModalPortal onClose={() => setPlanOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="plan-sheet-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPlanOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
          <div className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="plan-sheet-title" className="font-serif-display text-[22px] font-semibold">
                {tk.planSheetTitle}
              </h3>
              <button
                type="button"
                onClick={() => setPlanOpen(false)}
                aria-label={tk.closeAria}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-surface-soft)] text-[var(--text-secondary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isBehind && (
              <div className="rounded-2xl bg-[var(--danger-soft)] border border-[var(--danger)]/25 px-4 py-3 flex items-start gap-2 text-[13px] text-[var(--danger)] font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{tk.planCatchUpAlert(Math.abs(pacing.deltaPages))}</span>
              </div>
            )}
            {isAhead && (
              <div className="rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/25 px-4 py-3 text-[13px] text-[var(--accent)] font-medium">
                {tk.planAheadNote}
              </div>
            )}

            <div className="rounded-2xl bg-[var(--bg-input)] border border-[var(--border)] p-4 space-y-1">
              <p className="font-serif-display text-[32px] leading-none font-semibold tabular-nums text-[var(--text-primary)]">
                {todayTargetPages}{' '}
                <span className="font-sans text-[14px] font-medium text-[var(--text-secondary)]">
                  {tk.pagesUnit}
                </span>
              </p>
              <p className="text-[13px] text-[var(--text-secondary)]">
                {tk.planEstimate(todayTotalMinutes, perSolatPages, perSolatMinutes)}
              </p>
              <p className="text-[12px] text-[var(--text-muted)] pt-1">
                {tk.planMeta(pacing.activeDaysRemaining, pacing.pagesRemaining)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-surface-soft)]">
              <button
                type="button"
                onClick={() => onChangePaceStrategy('even')}
                className={`min-h-[42px] rounded-lg text-[13px] font-semibold transition ${
                  paceStrategy === 'even'
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {tk.paceEven}
              </button>
              <button
                type="button"
                onClick={() => onChangePaceStrategy('weekend')}
                className={`min-h-[42px] rounded-lg text-[13px] font-semibold transition ${
                  paceStrategy === 'weekend'
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {tk.paceWeekend}
              </button>
            </div>

            {paceStrategy === 'weekend' && (
              <p className="text-[13px] text-center text-[var(--text-secondary)]">
                {tk.paceWeekendDetail(weekendPlan.weekdayTarget, weekendPlan.weekendTarget)}
              </p>
            )}
          </div>
        </div>
        </ModalPortal>
      )}

      {/* SHEET 2: Page / Surah Picker (+ Undo -1) */}
      {pickerOpen && (
        <ModalPortal onClose={() => setPickerOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="picker-dialog-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPickerOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
          <div className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-5">
            <div className="flex items-center justify-between">
              <h3 id="picker-dialog-title" className="font-serif-display text-[22px] font-semibold">
                {tk.pickerTitle}
              </h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label={tk.closeAria}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-surface-soft)] text-[var(--text-secondary)]"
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
                  required
                  inputMode="numeric"
                  min={0}
                  max={TOTAL_MUSHAF_PAGES}
                  value={pickerPage}
                  onChange={(e) => setPickerPage(e.target.value)}
                  className="flex-1 min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] font-semibold tabular-nums"
                />
                <button
                  type="submit"
                  className="min-h-[48px] px-5 rounded-xl bg-[var(--accent)] text-white text-[14px] font-semibold"
                >
                  {tk.pickerApplyBtn}
                </button>
              </div>
              <p className="text-[13px] text-[var(--text-muted)]">
                {pickerPage.trim() === '' || clampPage(Number(pickerPage)) === 0
                  ? tk.notStarted
                  : tk.pickerPreview(
                      getJuzukFromPage(Number(pickerPage)),
                      getSurahFromPage(Number(pickerPage)).name
                    )}
              </p>
            </form>

            <hr className="border-[var(--border)]" />

            <div className="space-y-2.5">
              <label className="block text-[13px] font-semibold text-[var(--text-secondary)]">
                {tk.pickerSurahLabel}
              </label>
              <div className="flex gap-2.5">
                <select
                  value={pickerSurah}
                  onChange={(e) => setPickerSurah(e.target.value)}
                  className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)]"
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
                  className="min-h-[48px] px-5 rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--text-primary)] text-[14px] font-semibold"
                >
                  {tk.pickerGoBtn}
                </button>
              </div>
            </div>

            {me.current_page > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setPickerOpen(false);
                  void adjustPages(-1);
                }}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border)] text-[var(--text-secondary)] text-[13px] font-semibold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                {tk.undoOneBtn}
              </button>
            )}
          </div>
        </div>
        </ModalPortal>
      )}

      {/* SHEET 3: 30-Day Istiqamah Consistency Map */}
      {istiqamahOpen && (
        <ModalPortal onClose={() => setIstiqamahOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="istiqamah-sheet-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIstiqamahOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
          <div className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 id="istiqamah-sheet-title" className="font-serif-display text-[22px] font-semibold">
                  {tk.istiqamahSheetTitle}
                </h3>
                <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
                  {tk.istiqamahSummary(istiqamah.completedDays, istiqamah.days.length)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIstiqamahOpen(false)}
                aria-label={tk.closeAria}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-surface-soft)] text-[var(--text-secondary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--gold-soft)] border border-[var(--gold-border)] text-[var(--gold)] text-[13px] font-semibold">
              <Flame className="w-4 h-4" />
              {tk.istiqamahStreak(istiqamah.currentStreak)}
            </div>

            <div className="grid grid-cols-6 gap-2">
              {istiqamah.days.map((cell) => {
                let cellStyle = 'bg-[var(--bg-surface-soft)] text-[var(--text-muted)] border-transparent';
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
                    title={cell.dateKey}
                    className={`h-10 rounded-xl border flex items-center justify-center text-[12px] font-semibold tabular-nums ${cellStyle}`}
                  >
                    {cell.day}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-1 text-[12px] text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[var(--accent)]" />
                {tk.legendDone}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[var(--udzur)]" />
                {tk.legendUdzur}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[var(--danger)]/65" />
                {tk.legendMissed}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[var(--bg-surface-soft)] border border-[var(--border)]" />
                {tk.legendUpcoming}
              </span>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* SHEET 4: Bookmark Edit */}
      {bookmarkOpen && (
        <ModalPortal onClose={() => setBookmarkOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bookmark-sheet-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setBookmarkOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
          <form
            onSubmit={handleBookmarkSubmit}
            className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 id="bookmark-sheet-title" className="font-serif-display text-[22px] font-semibold">
                {tk.bookmarkSheetTitle}
              </h3>
              <button
                type="button"
                onClick={() => setBookmarkOpen(false)}
                aria-label={tk.closeAria}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-surface-soft)] text-[var(--text-secondary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              maxLength={120}
              placeholder={tk.bookmarkPlaceholder}
              value={bookmarkDraft}
              onChange={(e) => setBookmarkDraft(e.target.value)}
              className="w-full min-h-[50px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[50px] rounded-xl bg-[var(--accent)] text-white text-[14px] font-semibold"
            >
              {tk.saveBtn}
            </button>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* SHEET 5: Shareable Milestone Card PNG */}
      {shareOpen && (
        <ModalPortal onClose={() => setShareOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="milestone-dialog-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShareOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          >
          <div className="w-full max-w-[400px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-5 safe-bottom space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="milestone-dialog-title" className="font-serif-display text-[21px] font-semibold">
                {tk.shareCardTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label={tk.closeAria}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-surface-soft)] text-[var(--text-secondary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#DFB868]/35 bg-[#09261D]">
              <canvas ref={canvasRef} className="w-full max-h-[54dvh] object-contain block mx-auto" />
            </div>

            <button
              type="button"
              disabled={sharing}
              onClick={handleShareCard}
              className="w-full min-h-[50px] rounded-2xl bg-[var(--accent)] text-white font-semibold text-[14px] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {tk.shareCardDownload}
            </button>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
}
