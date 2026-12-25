import { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, RefreshCw, Sun } from 'lucide-react';
import AuthScreen from './components/AuthScreen';
import BottomNav from './components/BottomNav';
import GengTab from './components/GengTab';
import KhatamTab from './components/KhatamTab';
import SettingsTab from './components/SettingsTab';
import SupabaseSetupModal from './components/SupabaseSetupModal';
import TadarusTab from './components/TadarusTab';
import {
  TOTAL_MUSHAF_PAGES,
  formatRoomCodeDisplay,
  isInactiveOver24h,
  normalizeRoomCode,
} from './data/quranData';
import {
  TRANSLATIONS,
  loadLang,
  loadPaceStrategy,
  loadReadingSpeed,
  loadTheme,
  saveLang,
  savePaceStrategy,
  saveReadingSpeed,
  saveTheme,
  type Lang,
  type ThemeMode,
} from './i18n/translations';
import {
  adminResetMemberPin,
  changeMyPin,
  clearStoredSession,
  fetchRoomState,
  loadStoredSession,
  logoutAllSessions,
  logoutSession,
  performTadarusAction,
  removeMember,
  saveStoredSession,
  startNewTadarusRound,
  toggleRoomLock,
  updateMyProgress,
  updateRoomSettings,
} from './lib/api';
import type {
  PaceStrategy,
  ReadingSpeed,
  RoomState,
  SolatChecklistMap,
  StoredSession,
  TabId,
  TadarusAction,
} from './types';

function readInitialRoomCode(): string {
  try {
    const raw = new URLSearchParams(window.location.search).get('room') ?? '';
    return normalizeRoomCode(raw);
  } catch {
    return '';
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => loadLang());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [paceStrategy, setPaceStrategy] = useState<PaceStrategy>(() => loadPaceStrategy());
  const [readingSpeed, setReadingSpeed] = useState<ReadingSpeed>(() => loadReadingSpeed());
  const [initialRoomCode] = useState<string>(() => readInitialRoomCode());
  const [session, setSession] = useState<StoredSession | null>(() => loadStoredSession());
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('khatam');
  const [loading, setLoading] = useState<boolean>(Boolean(session));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [supabaseRefreshKey, setSupabaseRefreshKey] = useState(0);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const t = TRANSLATIONS[lang];

  const handleChangeLang = useCallback((next: Lang) => {
    setLang(next);
    saveLang(next);
  }, []);

  const handleChangeTheme = useCallback((next: ThemeMode) => {
    setTheme(next);
    saveTheme(next);
  }, []);

  const handleChangePaceStrategy = useCallback((next: PaceStrategy) => {
    setPaceStrategy(next);
    savePaceStrategy(next);
  }, []);

  const handleChangeReadingSpeed = useCallback((next: ReadingSpeed) => {
    setReadingSpeed(next);
    saveReadingSpeed(next);
  }, []);

  const toggleLang = useCallback(() => {
    handleChangeLang(lang === 'ms' ? 'en' : 'ms');
  }, [lang, handleChangeLang]);

  const toggleTheme = useCallback(() => {
    handleChangeTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, handleChangeTheme]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Clear stuck iOS Safari/PWA viewport scroll offset after keyboard or date picker closes
  useEffect(() => {
    const resetWindowScroll = () => {
      if (window.scrollY !== 0 || window.scrollX !== 0) {
        window.scrollTo(0, 0);
      }
    };
    const onResize = () => {
      if (window.visualViewport && window.visualViewport.height >= window.innerHeight - 20) {
        resetWindowScroll();
      }
    };
    window.addEventListener('focusout', resetWindowScroll);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('focusout', resetWindowScroll);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  const syncState = useCallback(
    async (activeSession: StoredSession, silent = false) => {
      if (!silent) setSyncing(true);
      setLoadError(null);
      try {
        const next = await fetchRoomState(activeSession);
        setRoomState(next);
      } catch (err) {
        const message = err instanceof Error ? err.message : t.toasts.errSync;
        if (message.includes('Sesi')) {
          clearStoredSession();
          setSession(null);
          setRoomState(null);
        } else {
          setLoadError(message);
        }
        if (!silent) showToast(message);
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [showToast, t.toasts.errSync]
  );

  useEffect(() => {
    if (!session) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void syncState(session, true);
  }, [session, syncState]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncState(session, true);
      }
    }, 15_000);
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        void syncState(session, true);
      }
    };
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [session, syncState]);

  function handleAuthenticated(nextSession: StoredSession) {
    saveStoredSession(nextSession);
    setLoadError(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('room')) {
        url.searchParams.delete('room');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // Ignore history API errors
    }
    setActiveTab('khatam');
    setSession(nextSession);
  }

  async function handleSaveProgress(payload: {
    currentPage: number;
    targetKhatam: number;
    solatChecklist: SolatChecklistMap;
    bookmarkNote: string;
    isUdzur: boolean;
    udzurDays: number;
  }) {
    if (!session) return;
    const bookmarkChanged =
      roomState !== null && payload.bookmarkNote.trim() !== roomState.me.bookmark_note;
    setBusy(true);
    try {
      const updated = await updateMyProgress(session, payload);
      setRoomState(updated);
      if (bookmarkChanged) showToast(t.toasts.bookmarkSaved);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errSaveProgress);
    } finally {
      setBusy(false);
    }
  }

  async function handleTadarusAction(juzukNumber: number, action: TadarusAction) {
    if (!session) return;
    setBusy(true);
    try {
      const updated = await performTadarusAction(session, juzukNumber, action);
      setRoomState(updated);
      showToast(
        action === 'claim'
          ? t.toasts.juzukClaimed(juzukNumber)
          : action === 'complete'
            ? t.toasts.juzukCompleted(juzukNumber)
            : t.toasts.juzukReleased(juzukNumber)
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errTadarus);
    } finally {
      setBusy(false);
    }
  }

  async function handleNewRound() {
    if (!session) return;
    setBusy(true);
    try {
      const updated = await startNewTadarusRound(session);
      setRoomState(updated);
      showToast(t.toasts.newRoundStarted(updated.room.tadarus_round));
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errNewRound);
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateRoom(params: {
    roomName: string;
    ramadhanDays: number;
    startDate: string;
  }) {
    if (!session) return;
    setBusy(true);
    try {
      const updated = await updateRoomSettings(session, params);
      setRoomState(updated);
      showToast(t.toasts.roomUpdated);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errUpdateRoom);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleRoomLock(isLocked: boolean) {
    if (!session) return;
    setBusy(true);
    try {
      const updated = await toggleRoomLock(session, isLocked);
      setRoomState(updated);
      showToast(isLocked ? t.toasts.roomLocked : t.toasts.roomUnlocked);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errSecurityAction);
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminResetPin(
    targetMemberId: string
  ): Promise<{ temp_pin: string; display_name: string } | null> {
    if (!session) return null;
    setBusy(true);
    try {
      return await adminResetMemberPin(session, targetMemberId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errPinReset);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handleChangeMyPin(oldPin: string, newPin: string): Promise<boolean> {
    if (!session) return false;
    setBusy(true);
    try {
      await changeMyPin(session, oldPin, newPin);
      showToast(t.toasts.pinChanged);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errPinChange);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!session) return;
    setBusy(true);
    try {
      const updated = await removeMember(session, memberId);
      setRoomState(updated);
      showToast(t.toasts.memberRemoved);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errRemoveMember);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    if (!session) return;
    setBusy(true);
    try {
      await logoutSession(session);
    } finally {
      setBusy(false);
      setSession(null);
      setRoomState(null);
    }
  }

  async function handleLogoutAll() {
    if (!session) return;
    setBusy(true);
    try {
      await logoutAllSessions(session);
      setSession(null);
      setRoomState(null);
      showToast(t.toasts.loggedOutAll);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errSecurityAction);
    } finally {
      setBusy(false);
    }
  }

  if (!session) {
    return (
      <div
        className="fixed inset-0 h-[100dvh] w-full overflow-y-auto overscroll-y-contain islamic-pattern-bg"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <AuthScreen
          lang={lang}
          theme={theme}
          initialRoomCode={initialRoomCode}
          onToggleLang={toggleLang}
          onToggleTheme={toggleTheme}
          onAuthenticated={handleAuthenticated}
          onOpenSupabaseSetup={() => setSetupOpen(true)}
          supabaseRefreshKey={supabaseRefreshKey}
        />
        <SupabaseSetupModal
          lang={lang}
          open={setupOpen}
          onClose={() => setSetupOpen(false)}
          onSaved={() => {
            setSupabaseRefreshKey((k) => k + 1);
            showToast(t.toasts.supabaseUpdated);
          }}
        />
        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[380px] w-[calc(100%-32px)] bg-[#142422] text-[#F4F0E6] border border-[#DFB868]/30 text-[13px] font-medium px-4 py-3 rounded-2xl shadow-xl text-center">
            {toast}
          </div>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden islamic-pattern-bg flex items-center justify-center px-4">
        <div className="mushaf-card rounded-3xl px-8 py-6 text-center">
          <div className="w-9 h-9 mx-auto rounded-full border-2 border-[var(--border)] border-t-[var(--accent)] animate-spin mb-3" />
          <p className="text-[14px] font-medium text-[var(--text-primary)]">{t.loading}</p>
        </div>
      </div>
    );
  }

  if (!roomState) {
    return (
      <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden islamic-pattern-bg flex items-center justify-center px-4">
        <div className="w-full max-w-[360px] mushaf-card rounded-3xl p-6 text-center space-y-4">
          <div className="space-y-1.5">
            <h1 className="font-serif-display text-[22px] font-semibold text-[var(--text-primary)]">
              {t.loadErrorTitle}
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
              {loadError ?? t.toasts.errSync}
            </p>
          </div>
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={syncing}
              onClick={() => void syncState(session, false)}
              className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] text-white text-[14px] font-semibold disabled:opacity-50"
            >
              {syncing ? t.loading : t.retryBtn}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleLogout()}
              className="w-full min-h-[46px] rounded-xl border border-[var(--border)] text-[var(--text-secondary)] text-[13px] font-semibold"
            >
              {t.signOutBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const inactiveCount = roomState.members.filter(
    (m) =>
      m.id !== roomState.me.id &&
      !m.is_udzur &&
      m.current_page < TOTAL_MUSHAF_PAGES &&
      isInactiveOver24h(m.last_updated_at)
  ).length;

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden islamic-pattern-bg flex justify-center">
      <div className="w-full max-w-[440px] h-full flex flex-col relative overflow-hidden">
        {/* Clean Header */}
        <header className="shrink-0 z-20 bg-[var(--bg-page)]/92 backdrop-blur-md border-b border-[var(--border)] safe-top">
          <div className="px-4 h-[60px] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-serif-display text-[20px] font-semibold text-[var(--text-primary)] truncate leading-tight">
                {roomState.room.room_name}
              </h1>
              <p className="text-[12px] text-[var(--text-muted)] truncate">
                {roomState.me.display_name} · {formatRoomCodeDisplay(roomState.room.room_code)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleLang}
                aria-label={t.header.langSwitchAria}
                className="min-h-[36px] px-2.5 rounded-full mushaf-card text-[11px] font-semibold text-[var(--text-primary)] touch-manipulation"
              >
                {lang === 'ms' ? 'BM' : 'EN'}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? t.header.themeLightAria : t.header.themeDarkAria}
                className="w-[36px] h-[36px] rounded-full mushaf-card flex items-center justify-center touch-manipulation"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-[var(--gold)]" />
                ) : (
                  <Moon className="w-4 h-4 text-[var(--accent)]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void syncState(session)}
                disabled={syncing}
                aria-label={t.header.syncAria}
                className="w-[36px] h-[36px] rounded-full mushaf-card flex items-center justify-center text-[var(--accent)] touch-manipulation"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          ref={mainScrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-4 pt-4 main-scroll-pad"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {activeTab === 'khatam' && (
            <KhatamTab
              lang={lang}
              room={roomState.room}
              me={roomState.me}
              loggedDates={roomState.my_logged_dates}
              paceStrategy={paceStrategy}
              readingSpeed={readingSpeed}
              busy={busy}
              onChangePaceStrategy={handleChangePaceStrategy}
              onSaveProgress={handleSaveProgress}
              onToast={showToast}
            />
          )}
          {activeTab === 'geng' && (
            <GengTab
              lang={lang}
              room={roomState.room}
              me={roomState.me}
              members={roomState.members}
              tadarus={roomState.tadarus}
              onToast={showToast}
            />
          )}
          {activeTab === 'tadarus' && (
            <TadarusTab
              lang={lang}
              room={roomState.room}
              me={roomState.me}
              tadarus={roomState.tadarus}
              busy={busy}
              onAction={handleTadarusAction}
              onNewRound={handleNewRound}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsTab
              lang={lang}
              theme={theme}
              readingSpeed={readingSpeed}
              room={roomState.room}
              me={roomState.me}
              members={roomState.members}
              busy={busy}
              onChangeLang={handleChangeLang}
              onChangeTheme={handleChangeTheme}
              onChangeReadingSpeed={handleChangeReadingSpeed}
              onSaveTargetKhatam={(target) =>
                handleSaveProgress({
                  currentPage: roomState.me.current_page,
                  targetKhatam: target,
                  solatChecklist: roomState.me.solat_checklist,
                  bookmarkNote: roomState.me.bookmark_note,
                  isUdzur: roomState.me.is_udzur,
                  udzurDays: roomState.me.udzur_days,
                })
              }
              onUpdateRoom={handleUpdateRoom}
              onToggleRoomLock={handleToggleRoomLock}
              onAdminResetPin={handleAdminResetPin}
              onChangeMyPin={handleChangeMyPin}
              onRemoveMember={handleRemoveMember}
              onOpenSupabaseSetup={() => setSetupOpen(true)}
              onLogout={handleLogout}
              onLogoutAll={handleLogoutAll}
              onToast={showToast}
            />
          )}
        </main>

        {/* Bottom Navigation */}
        <BottomNav
          lang={lang}
          activeTab={activeTab}
          onChange={setActiveTab}
          inactiveCount={inactiveCount}
        />

        {/* Toast */}
        {toast && (
          <div
            className="absolute left-1/2 -translate-x-1/2 z-40 max-w-[380px] w-[calc(100%-32px)] bg-[#142422] text-[#F4F0E6] border border-[#DFB868]/30 text-[13px] font-medium px-4 py-3 rounded-2xl shadow-xl text-center pointer-events-none"
            style={{ bottom: 'calc(92px + env(safe-area-inset-bottom, 0px))' }}
          >
            {toast}
          </div>
        )}

        <SupabaseSetupModal
          lang={lang}
          open={setupOpen}
          onClose={() => setSetupOpen(false)}
          onSaved={() => {
            setSupabaseRefreshKey((k) => k + 1);
            showToast(t.toasts.supabaseUpdated);
          }}
        />
      </div>
    </div>
  );
}
