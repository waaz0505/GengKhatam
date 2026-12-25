import { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, RefreshCw, Sun, WifiOff } from 'lucide-react';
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
  isMemberUdzurToday,
  normalizeRoomCode,
  pruneSolatChecklist,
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
import {
  applyOptimisticProgress,
  applyOptimisticTadarus,
  applyPendingQueueToState,
  clearOfflineData,
  countPendingItems,
  enqueueTadarusOp,
  isLikelyNetworkError,
  loadCachedRoomState,
  loadOfflineQueue,
  saveCachedRoomState,
  saveOfflineQueue,
  type OfflineQueue,
  type PendingProgressPayload,
  type PendingTadarusOp,
} from './lib/offlineCache';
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
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [pendingCount, setPendingCount] = useState<number>(0);
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const roomStateRef = useRef<RoomState | null>(null);
  const syncInFlightRef = useRef(false);
  const offlineNotifiedRef = useRef(false);
  const progressFlushTimerRef = useRef<number | null>(null);
  const progressFlushInFlightRef = useRef(false);
  const progressRevisionRef = useRef(0);
  const pendingBookmarkToastRef = useRef(false);

  useEffect(() => {
    roomStateRef.current = roomState;
  }, [roomState]);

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
      if (syncInFlightRef.current) return;
      if (silent && (progressFlushInFlightRef.current || progressFlushTimerRef.current !== null)) {
        return;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
        setLoading(false);
        setSyncing(false);
        return;
      }

      syncInFlightRef.current = true;
      if (!silent) setSyncing(true);
      setLoadError(null);

      try {
        let queue = loadOfflineQueue(activeSession.roomCode);
        let syncedCount = 0;
        const conflictMessages: string[] = [];
        let latestServerState: RoomState | null = null;

        // Flush pending personal progress first
        if (queue?.pendingProgress) {
          const payload = queue.pendingProgress;
          try {
            latestServerState = await updateMyProgress(activeSession, payload);
            const currentQueue = loadOfflineQueue(activeSession.roomCode) ?? queue;
            if (currentQueue.pendingProgress?.updatedAt === payload.updatedAt) {
              currentQueue.pendingProgress = null;
            }
            queue = currentQueue;
            saveOfflineQueue(queue);
            saveCachedRoomState(latestServerState);
            syncedCount++;
          } catch (err) {
            if (isLikelyNetworkError(err)) {
              setIsOnline(false);
              return;
            }
            const msg = err instanceof Error ? err.message : t.toasts.errSaveProgress;
            if (msg.includes('Sesi')) {
              clearStoredSession();
              clearOfflineData();
              setSession(null);
              setRoomState(null);
              setPendingCount(0);
              return;
            }
            const currentQueue = loadOfflineQueue(activeSession.roomCode) ?? queue;
            currentQueue.pendingProgress = null;
            queue = currentQueue;
            saveOfflineQueue(queue);
            conflictMessages.push(msg);
          }
        }

        // Flush pending tadarus actions in FIFO order (server FOR UPDATE wins on conflict)
        while (queue && queue.pendingTadarus.length > 0) {
          const op = queue.pendingTadarus[0];
          if (latestServerState && op.roundNumber !== latestServerState.room.tadarus_round) {
            queue = {
              ...queue,
              pendingTadarus: queue.pendingTadarus.slice(1),
            };
            saveOfflineQueue(queue);
            continue;
          }
          try {
            latestServerState = await performTadarusAction(
              activeSession,
              op.juzukNumber,
              op.action
            );
            const currentQueue = loadOfflineQueue(activeSession.roomCode) ?? queue;
            currentQueue.pendingTadarus = currentQueue.pendingTadarus.filter(
              (item) =>
                !(
                  item.roundNumber === op.roundNumber &&
                  item.juzukNumber === op.juzukNumber &&
                  item.action === op.action &&
                  item.queuedAt === op.queuedAt
                )
            );
            queue = currentQueue;
            saveOfflineQueue(queue);
            saveCachedRoomState(latestServerState);
            syncedCount++;
          } catch (err) {
            if (isLikelyNetworkError(err)) {
              setIsOnline(false);
              return;
            }
            const msg = err instanceof Error ? err.message : t.toasts.errTadarus;
            if (msg.includes('Sesi')) {
              clearStoredSession();
              clearOfflineData();
              setSession(null);
              setRoomState(null);
              setPendingCount(0);
              return;
            }
            const currentQueue = loadOfflineQueue(activeSession.roomCode) ?? queue;
            currentQueue.pendingTadarus = currentQueue.pendingTadarus.filter(
              (item) =>
                !(item.roundNumber === op.roundNumber && item.juzukNumber === op.juzukNumber)
            );
            queue = currentQueue;
            saveOfflineQueue(queue);
            conflictMessages.push(msg);
          }
        }

        // Pull latest authoritative state from Supabase
        const fresh = await fetchRoomState(activeSession);
        setIsOnline(true);
        offlineNotifiedRef.current = false;
        saveCachedRoomState(fresh);
        const remaining = loadOfflineQueue(activeSession.roomCode);
        setRoomState(applyPendingQueueToState(fresh, remaining));
        setPendingCount(countPendingItems(remaining));

        if (conflictMessages.length > 0) {
          showToast(conflictMessages[0]);
        } else if (syncedCount > 0) {
          showToast(t.toasts.offlineSynced(syncedCount));
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : t.toasts.errSync;
        if (message.includes('Sesi')) {
          clearStoredSession();
          clearOfflineData();
          setSession(null);
          setRoomState(null);
          setPendingCount(0);
        } else if (isLikelyNetworkError(err)) {
          setIsOnline(false);
          if (!roomStateRef.current) {
            setLoadError(message);
          }
        } else {
          if (!roomStateRef.current) {
            setLoadError(message);
          }
          if (!silent) showToast(message);
        }
      } finally {
        syncInFlightRef.current = false;
        setLoading(false);
        setSyncing(false);
      }
    },
    [showToast, t.toasts]
  );

  // Instant offline startup from cached state, then background sync
  useEffect(() => {
    if (!session) {
      setLoading(false);
      setPendingCount(0);
      return;
    }

    const cached = loadCachedRoomState(session.roomCode);
    const queue = loadOfflineQueue(session.roomCode);
    setPendingCount(countPendingItems(queue));

    if (cached) {
      setRoomState(applyPendingQueueToState(cached, queue));
      setLoading(false);
    } else {
      setLoading(true);
    }

    void syncState(session, true);
  }, [session, syncState]);

  // Listen to connectivity changes for immediate auto-sync when back online
  useEffect(() => {
    const onOffline = () => {
      setIsOnline(false);
    };
    const onOnline = () => {
      setIsOnline(true);
      offlineNotifiedRef.current = false;
      if (session) {
        void syncState(session, true);
      }
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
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

  const flushPendingProgress = useCallback(
    async (activeSession: StoredSession) => {
      if (progressFlushInFlightRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
        const q = loadOfflineQueue(activeSession.roomCode);
        setPendingCount(countPendingItems(q));
        return;
      }
      if (syncInFlightRef.current) {
        if (progressFlushTimerRef.current !== null) {
          window.clearTimeout(progressFlushTimerRef.current);
        }
        progressFlushTimerRef.current = window.setTimeout(() => {
          progressFlushTimerRef.current = null;
          void flushPendingProgress(activeSession);
        }, 300);
        return;
      }

      progressFlushInFlightRef.current = true;
      try {
        while (true) {
          const sentRevision = progressRevisionRef.current;
          const queue = loadOfflineQueue(activeSession.roomCode);
          const payloadToSend = queue?.pendingProgress;
          if (!payloadToSend) break;

          try {
            const updated = await updateMyProgress(activeSession, payloadToSend);
            setIsOnline(true);
            offlineNotifiedRef.current = false;
            saveCachedRoomState(updated);

            if (progressRevisionRef.current === sentRevision) {
              const qAfter = loadOfflineQueue(activeSession.roomCode);
              if (qAfter && qAfter.pendingProgress?.updatedAt === payloadToSend.updatedAt) {
                qAfter.pendingProgress = null;
                saveOfflineQueue(qAfter);
              }
              const remaining = loadOfflineQueue(activeSession.roomCode);
              const nextState = applyPendingQueueToState(updated, remaining);
              roomStateRef.current = nextState;
              setRoomState(nextState);
              setPendingCount(countPendingItems(remaining));

              if (pendingBookmarkToastRef.current) {
                pendingBookmarkToastRef.current = false;
                showToast(t.toasts.bookmarkSaved);
              }
              break;
            }
            // Newer tap arrived while in-flight: keep optimistic UI and flush latest revision
          } catch (err) {
            if (isLikelyNetworkError(err)) {
              setIsOnline(false);
              const qErr = loadOfflineQueue(activeSession.roomCode);
              setPendingCount(countPendingItems(qErr));
              if (!offlineNotifiedRef.current || pendingBookmarkToastRef.current) {
                offlineNotifiedRef.current = true;
                pendingBookmarkToastRef.current = false;
                showToast(t.toasts.savedOffline);
              }
              break;
            }
            const msg = err instanceof Error ? err.message : t.toasts.errSaveProgress;
            if (msg.includes('Sesi')) {
              clearStoredSession();
              clearOfflineData();
              setSession(null);
              setRoomState(null);
              setPendingCount(0);
              break;
            }
            const qAfter = loadOfflineQueue(activeSession.roomCode);
            if (qAfter && qAfter.pendingProgress?.updatedAt === payloadToSend.updatedAt) {
              qAfter.pendingProgress = null;
              saveOfflineQueue(qAfter);
              setPendingCount(countPendingItems(qAfter));
            }
            pendingBookmarkToastRef.current = false;
            showToast(msg);
            void syncState(activeSession, true);
            break;
          }
        }
      } finally {
        progressFlushInFlightRef.current = false;
      }
    },
    [showToast, syncState, t.toasts]
  );

  useEffect(() => {
    if (!session) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden' && progressFlushTimerRef.current !== null) {
        window.clearTimeout(progressFlushTimerRef.current);
        progressFlushTimerRef.current = null;
        void flushPendingProgress(session);
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      if (progressFlushTimerRef.current !== null) {
        window.clearTimeout(progressFlushTimerRef.current);
        progressFlushTimerRef.current = null;
      }
    };
  }, [session, flushPendingProgress]);

  async function handleSaveProgress(payload: {
    currentPage: number;
    targetKhatam: number;
    solatChecklist: SolatChecklistMap;
    bookmarkNote: string;
    isUdzur: boolean;
    udzurDays: number;
    udzurStartDate?: string | null;
    udzurEndDate?: string | null;
  }) {
    if (!session) return;
    const current = roomStateRef.current;
    const bookmarkChanged =
      current !== null && payload.bookmarkNote.trim() !== current.me.bookmark_note;

    const prunedChecklist = pruneSolatChecklist(payload.solatChecklist);
    const resolvedUdzurStart =
      payload.udzurStartDate !== undefined
        ? payload.udzurStartDate
        : (current?.me.udzur_start_date ?? null);
    const resolvedUdzurEnd =
      payload.udzurEndDate !== undefined
        ? payload.udzurEndDate
        : (current?.me.udzur_end_date ?? null);
    const pendingPayload: PendingProgressPayload = {
      currentPage: payload.currentPage,
      targetKhatam: payload.targetKhatam,
      solatChecklist: prunedChecklist,
      bookmarkNote: payload.bookmarkNote,
      isUdzur: payload.isUdzur,
      udzurDays: payload.udzurDays,
      udzurStartDate: resolvedUdzurStart,
      udzurEndDate: resolvedUdzurEnd,
      updatedAt: new Date().toISOString(),
    };

    progressRevisionRef.current += 1;
    if (bookmarkChanged) {
      pendingBookmarkToastRef.current = true;
    }

    let nextQueue: OfflineQueue | null = null;
    if (current) {
      nextQueue = loadOfflineQueue(session.roomCode) ?? {
        roomCode: session.roomCode,
        memberId: current.me.id,
        pendingProgress: null,
        pendingTadarus: [],
      };
      nextQueue.pendingProgress = pendingPayload;
      saveOfflineQueue(nextQueue);

      const optimistic = applyOptimisticProgress(current, pendingPayload);
      roomStateRef.current = optimistic;
      setRoomState(optimistic);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      setPendingCount(countPendingItems(nextQueue));
      if (!offlineNotifiedRef.current || bookmarkChanged) {
        offlineNotifiedRef.current = true;
        pendingBookmarkToastRef.current = false;
        showToast(t.toasts.savedOffline);
      }
      return;
    }

    if (progressFlushTimerRef.current !== null) {
      window.clearTimeout(progressFlushTimerRef.current);
      progressFlushTimerRef.current = null;
    }
    const delayMs = bookmarkChanged ? 0 : 260;
    progressFlushTimerRef.current = window.setTimeout(() => {
      progressFlushTimerRef.current = null;
      void flushPendingProgress(session);
    }, delayMs);
  }

  async function handleTadarusAction(juzukNumber: number, action: TadarusAction) {
    if (!session) return;
    const current = roomStateRef.current;
    if (!current) return;

    const op: PendingTadarusOp = {
      roundNumber: current.room.tadarus_round,
      juzukNumber,
      action,
      queuedAt: new Date().toISOString(),
    };

    const queueOfflineOp = () => {
      const existingQueue: OfflineQueue = loadOfflineQueue(session.roomCode) ?? {
        roomCode: session.roomCode,
        memberId: current.me.id,
        pendingProgress: null,
        pendingTadarus: [],
      };
      existingQueue.pendingTadarus = enqueueTadarusOp(existingQueue.pendingTadarus, op);
      saveOfflineQueue(existingQueue);
      setPendingCount(countPendingItems(existingQueue));

      const base = roomStateRef.current ?? current;
      setRoomState(applyOptimisticTadarus(base, op));
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      queueOfflineOp();
      if (!offlineNotifiedRef.current) {
        offlineNotifiedRef.current = true;
        showToast(t.toasts.savedOffline);
      }
      return;
    }

    setBusy(true);
    try {
      const updated = await performTadarusAction(session, juzukNumber, action);
      setIsOnline(true);
      offlineNotifiedRef.current = false;
      saveCachedRoomState(updated);
      const remaining = loadOfflineQueue(session.roomCode);
      setRoomState(applyPendingQueueToState(updated, remaining));
      setPendingCount(countPendingItems(remaining));
      showToast(
        action === 'claim'
          ? t.toasts.juzukClaimed(juzukNumber)
          : action === 'complete'
            ? t.toasts.juzukCompleted(juzukNumber)
            : t.toasts.juzukReleased(juzukNumber)
      );
    } catch (err) {
      if (isLikelyNetworkError(err)) {
        setIsOnline(false);
        queueOfflineOp();
        if (!offlineNotifiedRef.current) {
          offlineNotifiedRef.current = true;
          showToast(t.toasts.savedOffline);
        }
        return;
      }
      const msg = err instanceof Error ? err.message : t.toasts.errTadarus;
      if (msg.includes('Sesi')) {
        clearStoredSession();
        clearOfflineData();
        setSession(null);
        setRoomState(null);
        setPendingCount(0);
        return;
      }
      showToast(msg);
      void syncState(session, true);
    } finally {
      setBusy(false);
    }
  }

  async function handleNewRound() {
    if (!session) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast(t.toasts.onlineRequired);
      return;
    }
    setBusy(true);
    try {
      const updated = await startNewTadarusRound(session);
      saveCachedRoomState(updated);
      const remaining = loadOfflineQueue(session.roomCode);
      setRoomState(applyPendingQueueToState(updated, remaining));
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
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast(t.toasts.onlineRequired);
      return;
    }
    setBusy(true);
    try {
      const updated = await updateRoomSettings(session, params);
      saveCachedRoomState(updated);
      const remaining = loadOfflineQueue(session.roomCode);
      setRoomState(applyPendingQueueToState(updated, remaining));
      showToast(t.toasts.roomUpdated);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.toasts.errUpdateRoom);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleRoomLock(isLocked: boolean) {
    if (!session) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast(t.toasts.onlineRequired);
      return;
    }
    setBusy(true);
    try {
      const updated = await toggleRoomLock(session, isLocked);
      saveCachedRoomState(updated);
      const remaining = loadOfflineQueue(session.roomCode);
      setRoomState(applyPendingQueueToState(updated, remaining));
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
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast(t.toasts.onlineRequired);
      return null;
    }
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
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast(t.toasts.onlineRequired);
      return false;
    }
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
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast(t.toasts.onlineRequired);
      return;
    }
    setBusy(true);
    try {
      const updated = await removeMember(session, memberId);
      saveCachedRoomState(updated);
      const remaining = loadOfflineQueue(session.roomCode);
      setRoomState(applyPendingQueueToState(updated, remaining));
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
      clearOfflineData();
      setPendingCount(0);
      setBusy(false);
      setSession(null);
      setRoomState(null);
    }
  }

  async function handleLogoutAll() {
    if (!session) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast(t.toasts.onlineRequired);
      return;
    }
    setBusy(true);
    try {
      await logoutAllSessions(session);
      clearOfflineData();
      setPendingCount(0);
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
      !isMemberUdzurToday(m) &&
      m.current_page < TOTAL_MUSHAF_PAGES &&
      isInactiveOver24h(m.last_updated_at)
  ).length;

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden islamic-pattern-bg flex justify-center">
      <div className="w-full max-w-[440px] h-full flex flex-col relative overflow-hidden">
        {/* Clean Header */}
        <header className="shrink-0 z-20 bg-[var(--header-bg)] backdrop-blur-xl border-b border-[var(--border)] safe-top">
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

        {/* Compact Offline / Pending Sync Banner */}
        {(!isOnline || pendingCount > 0) && (
          <div className="shrink-0 z-10 px-4 py-2 bg-[var(--gold-soft)] border-b border-[var(--gold-border)] flex items-center justify-between gap-2 text-[12px] font-medium text-[var(--gold)]">
            <span className="flex items-center gap-1.5 min-w-0">
              {!isOnline ? (
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
              )}
              <span className="truncate">
                {!isOnline
                  ? pendingCount > 0
                    ? t.offline.offlinePending(pendingCount)
                    : t.offline.offlineIdle
                  : t.offline.syncingPending(pendingCount)}
              </span>
            </span>
            {isOnline && pendingCount > 0 && (
              <button
                type="button"
                disabled={syncing}
                onClick={() => void syncState(session)}
                className="px-2.5 py-1 rounded-full bg-[var(--gold)]/15 border border-[var(--gold-border)] text-[11px] font-semibold shrink-0 disabled:opacity-50"
              >
                {t.offline.syncNowBtn}
              </button>
            )}
          </div>
        )}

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
                  udzurStartDate: roomState.me.udzur_start_date,
                  udzurEndDate: roomState.me.udzur_end_date,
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
