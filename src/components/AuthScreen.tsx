import { useState } from 'react';
import { BookOpen, Database, Lock, Moon, Sun } from 'lucide-react';
import { getTodayDateKey } from '../data/quranData';
import { TRANSLATIONS, type Lang, type ThemeMode } from '../i18n/translations';
import { createRoom, joinRoom, loginMember } from '../lib/api';
import { isEnvSupabaseConfigured, isSupabaseConfigured } from '../lib/supabaseClient';
import type { StoredSession } from '../types';

type AuthMode = 'enter' | 'create';

interface AuthScreenProps {
  lang: Lang;
  theme: ThemeMode;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onAuthenticated: (session: StoredSession) => void;
  onOpenSupabaseSetup: () => void;
  supabaseRefreshKey: number;
}

export default function AuthScreen({
  lang,
  theme,
  onToggleLang,
  onToggleTheme,
  onAuthenticated,
  onOpenSupabaseSetup,
}: AuthScreenProps) {
  const t = TRANSLATIONS[lang];
  const ta = t.auth;
  const envConfigured = isEnvSupabaseConfigured();
  const configured = isSupabaseConfigured();
  const [mode, setMode] = useState<AuthMode>('enter');
  const [isFirstTime, setIsFirstTime] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [roomCode, setRoomCode] = useState('');
  const [roomSecret, setRoomSecret] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [pin, setPin] = useState('');

  const [roomName, setRoomName] = useState('');
  const [ramadhanDays, setRamadhanDays] = useState(30);
  const [startDate, setStartDate] = useState(() => getTodayDateKey());

  const showRoomSecret = mode === 'create' || isFirstTime;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!configured) {
      setError(ta.errNotConfigured);
      return;
    }

    const cleanCode = roomCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9]{4,16}$/.test(cleanCode)) {
      setError(ta.errRoomCode);
      return;
    }
    if (!/^[0-9]{4,6}$/.test(pin.trim())) {
      setError(ta.errPin);
      return;
    }

    setBusy(true);
    try {
      if (mode === 'create') {
        if (roomSecret.length < 4) throw new Error(ta.errSecret);
        const res = await createRoom({
          roomName: roomName.trim(),
          roomCode: cleanCode,
          roomSecret,
          ramadhanDays,
          startDate,
          creatorName: displayName.trim(),
          creatorPin: pin.trim(),
        });
        onAuthenticated({
          sessionToken: res.session_token,
          roomCode: res.room_code,
        });
      } else if (isFirstTime) {
        if (roomSecret.length < 4) throw new Error(ta.errSecret);
        const res = await joinRoom({
          roomCode: cleanCode,
          roomSecret,
          displayName: displayName.trim(),
          pin: pin.trim(),
        });
        onAuthenticated({
          sessionToken: res.session_token,
          roomCode: res.room_code,
        });
      } else {
        const res = await loginMember({
          roomCode: cleanCode,
          displayName: displayName.trim(),
          pin: pin.trim(),
        });
        onAuthenticated({
          sessionToken: res.session_token,
          roomCode: res.room_code,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : ta.errGeneric);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-[440px] min-h-[100dvh] mx-auto flex flex-col px-5 pb-10 safe-top safe-bottom relative z-10">
      {/* Top Glass Utility Bar */}
      <div className="flex items-center justify-end gap-2 pt-4">
        <button
          type="button"
          onClick={onToggleLang}
          aria-label={t.header.langSwitchAria}
          className="min-h-[38px] px-3.5 rounded-full glass-control text-[12px] font-semibold text-[var(--text-primary)] hover:opacity-90 transition touch-manipulation"
        >
          {lang === 'ms' ? 'BM · EN' : 'EN · BM'}
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? t.header.themeLightAria : t.header.themeDarkAria}
          className="w-[38px] h-[38px] rounded-full glass-control flex items-center justify-center text-[var(--text-primary)] hover:opacity-90 transition touch-manipulation"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Editorial Header */}
      <header className="pt-6 pb-6 text-center">
        <div className="w-14 h-14 mx-auto rounded-[20px] glass-hero flex items-center justify-center mb-3.5">
          <BookOpen className="w-7 h-7 text-[#F1DFB6]" strokeWidth={1.7} />
        </div>
        <h1 className="font-serif-display text-[36px] leading-tight font-semibold tracking-tight text-[var(--text-primary)]">
          GengKhatam
        </h1>
        <p className="text-[14px] text-[var(--text-secondary)] mt-1 font-medium">
          {t.brandSubtitle}
        </p>
      </header>

      {/* Setup Required Notice (only shown when Supabase env/config is missing) */}
      {!configured && (
        <section className="glass-spotlight rounded-3xl p-4 mb-4 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <Database className="w-5 h-5 text-[var(--gold)] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                {ta.setupRequiredTitle}
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {ta.setupRequiredBody}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSupabaseSetup}
            className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-white text-[13px] font-semibold hover:bg-[var(--accent-hover)] transition touch-manipulation"
          >
            {ta.setupRequiredBtn}
          </button>
        </section>
      )}

      {/* Frosted Glass Auth Card */}
      <section className="glass-surface rounded-3xl p-5">
        {/* Clean 2-Tab Segmented Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--bg-subtle)] mb-5">
          {(
            [
              ['enter', ta.tabEnter],
              ['create', ta.tabCreate],
            ] as [AuthMode, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setError('');
              }}
              className={`min-h-[44px] rounded-xl text-[14px] font-semibold transition touch-manipulation ${
                mode === id
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm border border-[var(--border-hairline)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'create' && (
            <div>
              <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
                {ta.roomNameLabel}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={40}
                placeholder={ta.roomNamePlaceholder}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
              />
            </div>
          )}

          <div>
            <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
              {ta.roomCodeLabel}
            </label>
            <input
              type="text"
              required
              autoCapitalize="characters"
              placeholder={ta.roomCodePlaceholder}
              maxLength={16}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-semibold tracking-wider focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
            />
          </div>

          {mode === 'enter' && (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold text-[var(--text-primary)] leading-snug">
                  {ta.firstTimeToggle}
                </p>
                <p className="text-[12px] text-[var(--text-muted)] leading-snug mt-0.5">
                  {ta.firstTimeHint}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isFirstTime}
                aria-label={ta.firstTimeToggle}
                onClick={() => {
                  setIsFirstTime((prev) => !prev);
                  setError('');
                }}
                className={`w-[50px] h-[30px] rounded-full p-0.5 transition-colors shrink-0 touch-manipulation ${
                  isFirstTime ? 'bg-[var(--accent)]' : 'bg-[var(--border-hairline)]'
                }`}
              >
                <span
                  className={`block w-[26px] h-[26px] rounded-full bg-white shadow-sm transition-transform ${
                    isFirstTime ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}

          {showRoomSecret && (
            <div>
              <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
                {ta.roomSecretLabel}
              </label>
              <input
                type="password"
                required
                minLength={4}
                maxLength={64}
                placeholder={ta.roomSecretPlaceholder}
                value={roomSecret}
                onChange={(e) => setRoomSecret(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
              />
            </div>
          )}

          {mode === 'create' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  {ta.startDateLabel}
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full min-h-[48px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  {ta.daysLabel}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={60}
                  value={ramadhanDays}
                  onChange={(e) =>
                    setRamadhanDays(Math.max(1, Math.min(60, Number(e.target.value) || 30)))
                  }
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-5 gap-3">
            <div className="col-span-3">
              <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
                {ta.displayNameLabel}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={24}
                placeholder={ta.displayNamePlaceholder}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
                PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4,6}"
                required
                maxLength={6}
                placeholder="4–6"
                aria-label={ta.pinLabel}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full min-h-[48px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {error && (
            <p className="text-[13px] font-medium text-[var(--danger)] bg-[var(--danger-soft)] border border-[var(--danger)]/25 rounded-xl px-3.5 py-3 leading-relaxed">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || !configured}
            className="w-full min-h-[52px] rounded-2xl bg-[var(--accent)] text-white font-semibold text-[15px] hover:bg-[var(--accent-hover)] disabled:opacity-50 active:scale-[0.99] transition touch-manipulation"
          >
            {busy
              ? ta.submitting
              : mode === 'create'
                ? ta.submitCreate
                : isFirstTime
                  ? ta.submitJoin
                  : ta.submitLogin}
          </button>
        </form>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[12px] text-[var(--text-muted)]">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>{ta.securityNote}</span>
        </p>
      </section>

      {/* Only show Supabase connection button when NOT pre-configured via env secrets */}
      {configured && !envConfigured && (
        <button
          type="button"
          onClick={onOpenSupabaseSetup}
          className="mt-4 mx-auto min-h-[40px] px-4 rounded-full glass-control text-[var(--text-secondary)] font-medium text-[12px] flex items-center justify-center gap-1.5 hover:text-[var(--text-primary)] transition touch-manipulation"
        >
          <Database className="w-3.5 h-3.5 text-[var(--accent)]" />
          {ta.manageSupabaseLink}
        </button>
      )}
    </div>
  );
}
