import { useEffect, useState } from 'react';
import {
  CalendarPlus,
  Copy,
  Database,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
} from 'lucide-react';
import { downloadIcsFile, generateRamadhanCalendarIcs } from '../data/quranData';
import { TRANSLATIONS, type Lang, type ThemeMode } from '../i18n/translations';
import { isEnvSupabaseConfigured } from '../lib/supabaseClient';
import type { MemberInfo, ReadingSpeed, RoomInfo } from '../types';

interface SettingsTabProps {
  lang: Lang;
  theme: ThemeMode;
  readingSpeed: ReadingSpeed;
  room: RoomInfo;
  me: MemberInfo;
  members: MemberInfo[];
  busy: boolean;
  onChangeLang: (lang: Lang) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeReadingSpeed: (speed: ReadingSpeed) => void;
  onSaveTargetKhatam: (target: number) => Promise<void>;
  onUpdateRoom: (params: {
    roomName: string;
    ramadhanDays: number;
    startDate: string;
  }) => Promise<void>;
  onToggleRoomLock: (isLocked: boolean) => Promise<void>;
  onRotateRoomSecret: (newSecret: string) => Promise<boolean>;
  onRemoveMember: (memberId: string) => Promise<void>;
  onOpenSupabaseSetup: () => void;
  onLogout: () => Promise<void>;
  onLogoutAll: () => Promise<void>;
  onToast: (message: string) => void;
}

export default function SettingsTab({
  lang,
  theme,
  readingSpeed,
  room,
  me,
  members,
  busy,
  onChangeLang,
  onChangeTheme,
  onChangeReadingSpeed,
  onSaveTargetKhatam,
  onUpdateRoom,
  onToggleRoomLock,
  onRotateRoomSecret,
  onRemoveMember,
  onOpenSupabaseSetup,
  onLogout,
  onLogoutAll,
  onToast,
}: SettingsTabProps) {
  const ts = TRANSLATIONS[lang].settings;
  const cancelBtn = TRANSLATIONS[lang].tadarus.cancelBtn;

  const [roomName, setRoomName] = useState(room.room_name);
  const [startDate, setStartDate] = useState(room.start_date);
  const [ramadhanDays, setRamadhanDays] = useState(room.ramadhan_days);
  const [morningTime, setMorningTime] = useState('06:15');
  const [nightTime, setNightTime] = useState('22:00');
  const [newSecret, setNewSecret] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  useEffect(() => {
    setRoomName(room.room_name);
    setStartDate(room.start_date);
    setRamadhanDays(room.ramadhan_days);
  }, [room.room_name, room.start_date, room.ramadhan_days]);

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(room.room_code);
      onToast(ts.copiedCodeToast(room.room_code));
    } catch {
      onToast(room.room_code);
    }
  }

  async function handleRoomSave(e: React.FormEvent) {
    e.preventDefault();
    await onUpdateRoom({ roomName, ramadhanDays, startDate });
  }

  async function handleRotateSecretSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onRotateRoomSecret(newSecret);
    if (ok) setNewSecret('');
  }

  function handleExportCalendar() {
    const ics = generateRamadhanCalendarIcs({
      roomName: room.room_name,
      startDate: room.start_date,
      ramadhanDays: room.ramadhan_days,
      morningTime,
      nightTime,
      lang,
    });
    downloadIcsFile(ics, `GengKhatam-${room.room_code}.ics`);
    onToast(ts.icsDownloadedToast);
  }

  const targetToRemove = members.find((m) => m.id === confirmRemoveId);

  return (
    <div className="space-y-5">
      {/* Appearance, Language & Reading Speed */}
      <section className="space-y-2">
        <h2 className="px-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {ts.appearanceSection}
        </h2>
        <div className="rounded-3xl glass-surface divide-y divide-[var(--border-hairline)] overflow-hidden">
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[14px] font-semibold text-[var(--text-primary)]">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-[var(--gold)]" />
              ) : (
                <Sun className="w-4 h-4 text-[var(--gold)]" />
              )}
              {ts.themeLabel}
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)]">
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`min-h-[36px] px-3 rounded-lg text-[13px] font-semibold transition ${
                  theme === 'light'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {ts.themeLight}
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`min-h-[36px] px-3 rounded-lg text-[13px] font-semibold transition ${
                  theme === 'dark'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {ts.themeDark}
              </button>
            </div>
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[14px] font-semibold text-[var(--text-primary)]">
              <Globe className="w-4 h-4 text-[var(--accent)]" />
              {ts.langLabel}
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)]">
              <button
                type="button"
                onClick={() => onChangeLang('ms')}
                className={`min-h-[36px] px-3 rounded-lg text-[13px] font-semibold transition ${
                  lang === 'ms'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                BM
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`min-h-[36px] px-3 rounded-lg text-[13px] font-semibold transition ${
                  lang === 'en'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div className="p-4 space-y-2.5">
            <p className="text-[13px] font-semibold text-[var(--text-secondary)]">
              {ts.speedLabel}
            </p>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
              {(
                [
                  ['slow', ts.speedSlow],
                  ['medium', ts.speedMedium],
                  ['fast', ts.speedFast],
                ] as [ReadingSpeed, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeReadingSpeed(id)}
                  className={`min-h-[38px] rounded-lg text-[12px] font-semibold transition ${
                    readingSpeed === id
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Phone Calendar Reminders (.ics) */}
      <section className="space-y-2">
        <h2 className="px-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {ts.calendarSection}
        </h2>
        <div className="rounded-3xl glass-surface p-5 space-y-4">
          <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
            {ts.calendarDesc}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1">
                {ts.morningLabel}
              </label>
              <input
                type="time"
                value={morningTime}
                onChange={(e) => setMorningTime(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1">
                {ts.nightLabel}
              </label>
              <input
                type="time"
                value={nightTime}
                onChange={(e) => setNightTime(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)]"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportCalendar}
            className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] text-white text-[13px] font-semibold flex items-center justify-center gap-2 hover:bg-[var(--accent-hover)] transition touch-manipulation"
          >
            <CalendarPlus className="w-4 h-4 shrink-0" />
            <span>{ts.downloadIcsBtn}</span>
          </button>
        </div>
      </section>

      {/* Active Circle & Personal Goal */}
      <section className="space-y-2">
        <h2 className="px-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {ts.roomSection}
        </h2>
        <div className="rounded-3xl glass-surface divide-y divide-[var(--border-hairline)] overflow-hidden">
          <div className="p-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-serif-display text-[20px] font-semibold text-[var(--text-primary)] truncate">
                  {room.room_name}
                </h3>
                {room.is_locked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold)]/35 shrink-0">
                    <Lock className="w-3 h-3" />
                    {ts.lockedBadge}
                  </span>
                )}
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
                {ts.roomCode(room.room_code, room.ramadhan_days)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[42px] px-3.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/25 text-[var(--accent)] text-[13px] font-semibold flex items-center gap-1.5 shrink-0 touch-manipulation"
            >
              <Copy className="w-3.5 h-3.5" />
              {ts.copyCodeBtn}
            </button>
          </div>

          <div className="p-5">
            <p className="text-[13px] font-semibold text-[var(--text-secondary)] mb-3">
              {ts.targetLabel}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={busy}
                  onClick={() => onSaveTargetKhatam(n)}
                  className={`min-h-[46px] rounded-xl border text-[13px] font-semibold transition touch-manipulation ${
                    me.target_khatam === n
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                  }`}
                >
                  {ts.targetOption(n)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Admin Settings + Hardened Controls */}
      {me.role === 'admin' && (
        <section className="space-y-2">
          <h2 className="px-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {ts.adminSection}
          </h2>
          <div className="rounded-3xl glass-surface p-5 space-y-5">
            {/* Lock Room Toggle */}
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--gold-soft)] text-[var(--gold)] flex items-center justify-center shrink-0 mt-0.5">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {ts.lockRoomTitle}
                  </h3>
                  <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                    {ts.lockRoomDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={room.is_locked}
                aria-label={ts.lockRoomTitle}
                disabled={busy}
                onClick={() => onToggleRoomLock(!room.is_locked)}
                className={`w-[50px] h-[30px] rounded-full p-0.5 transition-colors shrink-0 touch-manipulation ${
                  room.is_locked ? 'bg-[var(--gold)]' : 'bg-[var(--border-hairline)]'
                }`}
              >
                <span
                  className={`block w-[26px] h-[26px] rounded-full bg-white shadow-sm transition-transform ${
                    room.is_locked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Rotate Room Passcode */}
            <form
              onSubmit={handleRotateSecretSubmit}
              className="space-y-2.5 pb-4 border-b border-[var(--border-hairline)]"
            >
              <label className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-secondary)]">
                <KeyRound className="w-4 h-4 text-[var(--accent)]" />
                {ts.rotateSecretLabel}
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  minLength={4}
                  maxLength={64}
                  placeholder={ts.rotateSecretPlaceholder}
                  value={newSecret}
                  onChange={(e) => setNewSecret(e.target.value)}
                  className="flex-1 min-w-0 min-h-[46px] px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <button
                  type="submit"
                  disabled={busy || newSecret.length < 4}
                  className="min-h-[46px] px-4 rounded-xl bg-[var(--accent)] text-white text-[13px] font-semibold disabled:opacity-45 shrink-0"
                >
                  {ts.rotateSecretBtn}
                </button>
              </div>
            </form>

            {/* Room Name / Date / Days */}
            <form onSubmit={handleRoomSave} className="space-y-3.5">
              <div>
                <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  {ts.roomNameLabel}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
                    {ts.startDateLabel}
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full min-h-[48px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1.5">
                    {ts.daysLabel}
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
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/75 text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] text-white text-[14px] font-semibold hover:bg-[var(--accent-hover)]"
              >
                {ts.saveRoomBtn}
              </button>
            </form>

            {members.length > 1 && (
              <div className="pt-4 border-t border-[var(--border-hairline)]">
                <p className="text-[13px] font-semibold text-[var(--text-secondary)] mb-2.5">
                  {ts.manageMembersLabel}
                </p>
                <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] overflow-hidden">
                  {members
                    .filter((m) => m.id !== me.id)
                    .map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between bg-[var(--bg-subtle)] px-4 py-2.5"
                      >
                        <span className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                          {m.display_name}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmRemoveId(m.id)}
                          className="min-h-[36px] px-3 rounded-lg text-[var(--danger)] hover:bg-[var(--danger-soft)] text-[13px] font-semibold flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {ts.removeBtn}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Security & Session Management */}
      <section className="space-y-2">
        <h2 className="px-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {ts.securitySection}
        </h2>
        <div className="rounded-3xl glass-surface p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                {ts.securityTitle}
              </h3>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                {ts.securityDesc}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {!isEnvSupabaseConfigured() && (
              <button
                type="button"
                onClick={onOpenSupabaseSetup}
                className="w-full min-h-[46px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] text-[13px] font-semibold flex items-center justify-center gap-2 touch-manipulation"
              >
                <Database className="w-4 h-4 text-[var(--accent)]" />
                {ts.manageSupabaseBtn}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmLogoutAll(true)}
              className="w-full min-h-[46px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] text-[13px] font-semibold flex items-center justify-center gap-2 touch-manipulation"
            >
              <Smartphone className="w-4 h-4 text-[var(--gold)]" />
              {ts.logoutAllBtn}
            </button>
          </div>
        </div>
      </section>

      {/* Sign Out Current Device */}
      <button
        type="button"
        disabled={busy}
        onClick={onLogout}
        className="w-full min-h-[50px] rounded-2xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] text-[var(--danger)] font-semibold text-[14px] flex items-center justify-center gap-2 hover:opacity-90 transition touch-manipulation"
      >
        <LogOut className="w-4 h-4" />
        {ts.logoutBtn(me.display_name)}
      </button>

      {/* Confirm Remove Member Dialog */}
      {targetToRemove && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-member-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
        >
          <div className="w-full max-w-[440px] glass-strong rounded-t-3xl sm:rounded-3xl p-6 safe-bottom shadow-2xl space-y-4">
            <h3
              id="remove-member-title"
              className="font-serif-display text-[22px] font-semibold text-[var(--text-primary)]"
            >
              {ts.confirmRemoveTitle(targetToRemove.display_name)}
            </h3>
            <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
              {ts.confirmRemoveBody}
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmRemoveId(null)}
                className="flex-1 min-h-[48px] rounded-xl border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-[14px]"
              >
                {cancelBtn}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const id = targetToRemove.id;
                  setConfirmRemoveId(null);
                  await onRemoveMember(id);
                }}
                className="flex-1 min-h-[48px] rounded-xl bg-[var(--danger)] text-white font-semibold text-[14px]"
              >
                {ts.confirmRemoveBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Logout All Devices Dialog */}
      {confirmLogoutAll && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-all-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
        >
          <div className="w-full max-w-[440px] glass-strong rounded-t-3xl sm:rounded-3xl p-6 safe-bottom shadow-2xl space-y-4">
            <h3
              id="logout-all-title"
              className="font-serif-display text-[22px] font-semibold text-[var(--text-primary)]"
            >
              {ts.confirmLogoutAllTitle}
            </h3>
            <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
              {ts.confirmLogoutAllBody}
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmLogoutAll(false)}
                className="flex-1 min-h-[48px] rounded-xl border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-[14px]"
              >
                {cancelBtn}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setConfirmLogoutAll(false);
                  await onLogoutAll();
                }}
                className="flex-1 min-h-[48px] rounded-xl bg-[var(--danger)] text-white font-semibold text-[14px]"
              >
                {ts.confirmLogoutAllBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
