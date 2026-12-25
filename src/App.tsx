import { useCallback, useEffect, useState } from 'react';
import { Moon, RefreshCw, Sun } from 'lucide-react';
import bgDark from './assets/bg-dark.jpg';
import bgLight from './assets/bg-light.jpg';
import AuthScreen from './components/AuthScreen';
import BottomNav from './components/BottomNav';
import GengTab from './components/GengTab';
import KhatamTab from './components/KhatamTab';
import SettingsTab from './components/SettingsTab';
import SupabaseSetupModal from './components/SupabaseSetupModal';
import TadarusTab from './components/TadarusTab';
import { TOTAL_MUSHAF_PAGES, isInactiveOver24h } from './data/quranData';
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
  clearStoredSession,
  fetchRoomState,
  loadStoredSession,
  logoutAllSessions,
  logoutSession,
  performTadarusAction,
  removeMember,
  rotateRoomSecret,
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

export default function App() {
  const [lang, setLang] = useState<Lang>(() => loadLang());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [paceStrategy, setPaceStrategy] = useState<PaceStrategy>(() => loadPaceStrategy());
  const [readingSpeed, setReadingSpeed] = useState<ReadingSpeed>(() => loadReadingSpeed());
  const [session, setSession] = useState<StoredSession | null>(() => loadStoredSession());
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('khatam');
  const [loading, setLoading] = useState<boolean>(Boolean(session));
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [supabaseRefreshKey, setSupabaseRefreshKey] = useState(0);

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

  const syncState = useCallback(
    async (activeSession: StoredSession, silent = false) => {
      if (!silent) setSyncing(true);
      try {
        const next = await fetchRoomState(activeSession);
        setRoomState(next);
      } catch (err) {
        const message = err instanceof Error ? err.message : t.toasts.errSync;
        if (message.includes('Sesi')) {
          clearStoredSession();
          setSession(null);
          setRoomState(null);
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

  async function handleRotateRoomSecret(newSecret: string): Promise<boolean> {
    if (!session) return false;
    if (newSecret.trim().length < 4) {
      showToast(t.toasts.secretTooShort);
      return false;
    }
    setBusy(true);
    try {
      await rotateRoomSecret(session, newSecret.trim());
      showToast(t.toasts.secretRotated);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errSecurityAction);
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

  // Full-bleed Mosque backdrop + atmospheric scrim
  const backdrop = (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <img
        src={theme === 'dark' ? bgDark : bgLight}
        alt=""
        aria-hidden="true"
        className="w-full h-full object-cover scale-105 blur-[2.5px] transition-all duration-500"
      />
      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{ background: 'var(--scrim-overlay)' }}
      />
    </div>
  );

  if (!session) {
    return (
      <>
        {backdrop}
        <AuthScreen
          lang={lang}
          theme={theme}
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
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[380px] w-[calc(100%-32px)] bg-[#14221C]/95 backdrop-blur-md text-[#F6F3EC] border border-white/15 text-[13px] font-medium px-4 py-3 rounded-2xl shadow-xl text-center">
            {toast}
          </div>
        )}
      </>
    );
  }

  if (loading || !roomState) {
    return (
      <>
        {backdrop}
        <div className="min-h-[100dvh] flex items-center justify-center px-4 relative z-10">
          <div className="glass-surface rounded-3xl px-8 py-6 text-center">
            <div className="w-9 h-9 mx-auto rounded-full border-2 border-[var(--border-hairline)] border-t-[var(--accent)] animate-spin mb-3" />
            <p className="text-[14px] font-medium text-[var(--text-primary)]">{t.loading}</p>
          </div>
        </div>
      </>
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
    <>
      {backdrop}
      <div className="min-h-[100dvh] flex justify-center relative z-10">
        <div className="w-full max-w-[440px] min-h-[100dvh] relative">
          {/* Frosted Sticky Header */}
          <header className="sticky top-0 z-20 glass-surface border-x-0 border-t-0 safe-top">
            <div className="px-5 h-[62px] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-serif-display text-[20px] font-semibold text-[var(--text-primary)] truncate leading-tight">
                  {roomState.room.room_name}
                </h1>
                <p className="text-[12px] text-[var(--text-secondary)] truncate">
                  {roomState.me.display_name} · {roomState.room.room_code}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={toggleLang}
                  aria-label={t.header.langSwitchAria}
                  className="min-h-[36px] px-2.5 rounded-full glass-control text-[11px] font-semibold text-[var(--text-primary)] hover:opacity-90 transition touch-manipulation"
                >
                  {lang === 'ms' ? 'BM' : 'EN'}
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? t.header.themeLightAria : t.header.themeDarkAria}
                  className="w-[36px] h-[36px] rounded-full glass-control flex items-center justify-center text-[var(--text-primary)] hover:opacity-90 transition touch-manipulation"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => void syncState(session)}
                  disabled={syncing}
                  aria-label={t.header.syncAria}
                  className="w-[36px] h-[36px] rounded-full glass-control flex items-center justify-center text-[var(--accent)] hover:opacity-90 transition touch-manipulation"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="px-4 pt-4 pb-32">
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
                onRotateRoomSecret={handleRotateRoomSecret}
                onRemoveMember={handleRemoveMember}
                onOpenSupabaseSetup={() => setSetupOpen(true)}
                onLogout={handleLogout}
                onLogoutAll={handleLogoutAll}
                onToast={showToast}
              />
            )}
          </main>

          {/* Floating iOS Glass Pill Nav */}
          <BottomNav
            lang={lang}
            activeTab={activeTab}
            onChange={setActiveTab}
            inactiveCount={inactiveCount}
          />

          {/* Toast */}
          {toast && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 max-w-[380px] w-[calc(100%-32px)] bg-[#14221C]/95 backdrop-blur-md text-[#F6F3EC] border border-white/15 text-[13px] font-medium px-4 py-3 rounded-2xl shadow-xl text-center">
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
    </>
  );
}
