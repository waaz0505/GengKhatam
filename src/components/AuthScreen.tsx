import { useState } from 'react';
import { Database, Lock, Moon, RefreshCw, Sun } from 'lucide-react';
import {
  formatRoomCodeDisplay,
  generateMeetRoomCode,
  getTodayDateKey,
  normalizeRoomCode,
} from '../data/quranData';
import { TRANSLATIONS, type Lang, type ThemeMode } from '../i18n/translations';
import { createRoom, joinRoom, loginMember } from '../lib/api';
import { isEnvSupabaseConfigured, isSupabaseConfigured } from '../lib/supabaseClient';
import type { StoredSession } from '../types';
import { RehalQuranIcon } from './IslamicIcons';

type AuthTab = 'enter' | 'create';
type EntryKind = 'existing' | 'new';

interface AuthScreenProps {
  lang: Lang;
  theme: ThemeMode;
  initialRoomCode?: string;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onAuthenticated: (session: StoredSession) => void;
  onOpenSupabaseSetup: () => void;
  supabaseRefreshKey: number;
}

export default function AuthScreen({
  lang,
  theme,
  initialRoomCode = '',
  onToggleLang,
  onToggleTheme,
  onAuthenticated,
  onOpenSupabaseSetup,
}: AuthScreenProps) {
  const t = TRANSLATIONS[lang];
  const ta = t.auth;
  const envConfigured = isEnvSupabaseConfigured();
  const configured = isSupabaseConfigured();

  const [tab, setTab] = useState<AuthTab>('enter');
  const [entryKind, setEntryKind] = useState<EntryKind>(initialRoomCode ? 'new' : 'existing');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [enterCode, setEnterCode] = useState(() =>
    initialRoomCode ? formatRoomCodeDisplay(initialRoomCode) : ''
  );
  const [createCode, setCreateCode] = useState(() => generateMeetRoomCode());
  const [roomName, setRoomName] = useState('');
  const [ramadhanDaysInput, setRamadhanDaysInput] = useState('30');
  const [startDate, setStartDate] = useState(() => getTodayDateKey());
  const [displayName, setDisplayName] = useState('');
  const [pin, setPin] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!configured) {
      setError(ta.errNotConfigured);
      return;
    }

    const cleanCode = normalizeRoomCode(tab === 'create' ? createCode : enterCode);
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
      if (tab === 'create') {
        const parsedDays = Number(ramadhanDaysInput);
        const clampedDays =
          Number.isFinite(parsedDays) && parsedDays >= 1 ? Math.min(60, Math.round(parsedDays)) : 30;
        setRamadhanDaysInput(String(clampedDays));
        const res = await createRoom({
          roomName: roomName.trim(),
          roomCode: cleanCode,
          ramadhanDays: clampedDays,
          startDate,
          creatorName: displayName.trim(),
          creatorPin: pin.trim(),
        });
        onAuthenticated({
          sessionToken: res.session_token,
          roomCode: res.room_code,
        });
      } else if (entryKind === 'new') {
        const res = await joinRoom({
          roomCode: cleanCode,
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
    <div className="w-full max-w-[440px] min-h-[100dvh] mx-auto flex flex-col px-5 pb-10 safe-top safe-bottom">
      {/* Top utility row */}
      <div className="flex items-center justify-end gap-2 pt-4">
        <button
          type="button"
          onClick={onToggleLang}
          aria-label={t.header.langSwitchAria}
          className="min-h-[38px] px-3.5 rounded-full mushaf-card text-[12px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] transition touch-manipulation"
        >
          {lang === 'ms' ? 'BM · EN' : 'EN · BM'}
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? t.header.themeLightAria : t.header.themeDarkAria}
          className="w-[38px] h-[38px] rounded-full mushaf-card flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] transition touch-manipulation"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-[var(--gold)]" /> : <Moon className="w-4 h-4 text-[var(--accent)]" />}
        </button>
      </div>

      {/* Serene Islamic Brand Header */}
      <header className="pt-7 pb-6 text-center">
        <div className="w-16 h-16 mx-auto rounded-[22px] mushaf-hero flex items-center justify-center mb-4">
          <RehalQuranIcon className="w-8 h-8 text-[#F2E0B6]" />
        </div>
        <h1 className="font-serif-display text-[36px] leading-tight font-semibold tracking-tight text-[var(--text-primary)]">
          GengKhatam
        </h1>
        <p className="text-[14px] text-[var(--text-secondary)] mt-1">{t.brandSubtitle}</p>
      </header>

      {/* Setup notice ONLY when unconfigured */}
      {!configured && (
        <section className="rounded-3xl bg-[var(--gold-soft)] border border-[var(--gold-border)] p-4 mb-4 space-y-2.5">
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
            className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-white text-[13px] font-semibold"
          >
            {ta.setupRequiredBtn}
          </button>
        </section>
      )}

      {/* Main Auth Card */}
      <section className="mushaf-card rounded-3xl p-5">
        {/* 2-Tab Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--bg-surface-soft)] mb-5">
          {(
            [
              ['enter', ta.tabEnter],
              ['create', ta.tabCreate],
            ] as [AuthTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setError('');
              }}
              className={`min-h-[44px] rounded-xl text-[14px] font-semibold transition touch-manipulation ${
                tab === id
                  ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'enter' ? (
            <>
              {/* Clear inline toggle: Returning vs First-time */}
              <div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['existing', ta.existingMember],
                      ['new', ta.newMember],
                    ] as [EntryKind, string][]
                  ).map(([kind, label]) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => {
                        setEntryKind(kind);
                        setError('');
                      }}
                      className={`min-h-[40px] rounded-xl border text-[13px] font-semibold transition touch-manipulation ${
                        entryKind === kind
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                          : 'bg-transparent border-[var(--border)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-[12px] text-[var(--text-muted)] mt-1.5 text-center">
                  {entryKind === 'new' ? ta.newHint : ta.existingHint}
                </p>
              </div>

              {/* Google Meet-style Room Code */}
              <div>
                <label
                  htmlFor="auth-enter-code"
                  className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  {ta.roomCodeLabel}
                </label>
                <input
                  id="auth-enter-code"
                  type="text"
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
                  placeholder={ta.roomCodePlaceholder}
                  maxLength={18}
                  value={enterCode}
                  onChange={(e) => {
                    const cleaned = normalizeRoomCode(e.target.value);
                    setEnterCode(cleaned.length === 6 ? formatRoomCodeDisplay(cleaned) : cleaned);
                  }}
                  className="w-full min-h-[50px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-[17px] font-semibold tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label
                  htmlFor="auth-room-name"
                  className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  {ta.roomNameLabel}
                </label>
                <input
                  id="auth-room-name"
                  type="text"
                  required
                  autoComplete="off"
                  minLength={2}
                  maxLength={40}
                  placeholder={ta.roomNamePlaceholder}
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-create-code"
                  className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  {ta.roomCodeLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="auth-create-code"
                    type="text"
                    required
                    autoComplete="off"
                    autoCapitalize="characters"
                    maxLength={18}
                    value={createCode}
                    onChange={(e) => setCreateCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                    className="flex-1 min-w-0 min-h-[48px] px-4 rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--text-primary)] font-semibold tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-[var(--gold)]/30"
                  />
                  <button
                    type="button"
                    aria-label={ta.regenCodeAria}
                    onClick={() => setCreateCode(generateMeetRoomCode())}
                    className="w-[48px] min-h-[48px] rounded-xl border border-[var(--border)] bg-[var(--bg-surface-soft)] text-[var(--accent)] flex items-center justify-center shrink-0 touch-manipulation"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-3">
                <div className="col-span-3 min-w-0">
                  <label
                    htmlFor="auth-start-date"
                    className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5"
                  >
                    {ta.startDateLabel}
                  </label>
                  <input
                    id="auth-start-date"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full min-w-0 max-w-full h-[48px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)] appearance-none"
                  />
                </div>
                <div className="col-span-2 min-w-0">
                  <label
                    htmlFor="auth-days"
                    className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5"
                  >
                    {ta.daysLabel}
                  </label>
                  <input
                    id="auth-days"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    required
                    value={ramadhanDaysInput}
                    onChange={(e) =>
                      setRamadhanDaysInput(e.target.value.replace(/\D/g, '').slice(0, 2))
                    }
                    onBlur={() => {
                      const n = Number(ramadhanDaysInput);
                      setRamadhanDaysInput(
                        String(Number.isFinite(n) && n >= 1 ? Math.min(60, Math.round(n)) : 30)
                      );
                    }}
                    className="w-full min-w-0 h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)] tabular-nums"
                  />
                </div>
              </div>
            </>
          )}

          {/* Display Name & PIN */}
          <div className="grid grid-cols-5 gap-3">
            <div className="col-span-3">
              <label
                htmlFor="auth-display-name"
                className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                {ta.displayNameLabel}
              </label>
              <input
                id="auth-display-name"
                type="text"
                autoComplete="username"
                required
                minLength={2}
                maxLength={24}
                placeholder={ta.displayNamePlaceholder}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
              />
            </div>
            <div className="col-span-2">
              <label
                htmlFor="auth-pin"
                className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                PIN
              </label>
              <input
                id="auth-pin"
                type="password"
                autoComplete={
                  tab === 'create' || entryKind === 'new' ? 'new-password' : 'current-password'
                }
                inputMode="numeric"
                pattern="[0-9]{4,6}"
                required
                maxLength={6}
                placeholder="4–6"
                aria-label={ta.pinLabel}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full min-h-[48px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25 focus:border-[var(--accent)]"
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
              : tab === 'create'
                ? ta.submitCreate
                : entryKind === 'new'
                  ? ta.submitJoin
                  : ta.submitLogin}
          </button>
        </form>

        <div className="mt-4 space-y-1.5 text-center">
          {tab === 'enter' && entryKind === 'existing' && (
            <p className="text-[12px] text-[var(--text-secondary)]">{ta.forgotPinHint}</p>
          )}
          <p className="flex items-center justify-center gap-1.5 text-[12px] text-[var(--text-muted)]">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>{ta.securityNote}</span>
          </p>
        </div>
      </section>

      {configured && !envConfigured && (
        <button
          type="button"
          onClick={onOpenSupabaseSetup}
          className="mt-4 mx-auto min-h-[40px] px-4 rounded-full mushaf-card text-[var(--text-secondary)] font-medium text-[12px] flex items-center justify-center gap-1.5"
        >
          <Database className="w-3.5 h-3.5 text-[var(--accent)]" />
          {ta.manageSupabaseLink}
        </button>
      )}
    </div>
  );
}
