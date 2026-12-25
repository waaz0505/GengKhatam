import { useEffect, useState } from 'react';
import {
  CalendarPlus,
  ChevronRight,
  Copy,
  Database,
  Globe,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildRoomInviteUrl,
  downloadIcsFile,
  formatRoomCodeDisplay,
  generateRamadhanCalendarIcs,
} from '../data/quranData';
import { TRANSLATIONS, type Lang, type ThemeMode } from '../i18n/translations';
import { isEnvSupabaseConfigured } from '../lib/supabaseClient';
import type { MemberInfo, ReadingSpeed, RoomInfo } from '../types';
import ModalPortal from './ModalPortal';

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
  onAdminResetPin: (targetMemberId: string) => Promise<{ temp_pin: string; display_name: string } | null>;
  onChangeMyPin: (oldPin: string, newPin: string) => Promise<boolean>;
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
  onAdminResetPin,
  onChangeMyPin,
  onRemoveMember,
  onOpenSupabaseSetup,
  onLogout,
  onLogoutAll,
  onToast,
}: SettingsTabProps) {
  const ts = TRANSLATIONS[lang].settings;
  const cancelBtn = TRANSLATIONS[lang].tadarus.cancelBtn;
  const closeAria = TRANSLATIONS[lang].khatam.closeAria;

  const [roomName, setRoomName] = useState(room.room_name);
  const [startDate, setStartDate] = useState(room.start_date);
  const [ramadhanDaysInput, setRamadhanDaysInput] = useState(String(room.ramadhan_days));

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [morningTime, setMorningTime] = useState('06:15');
  const [nightTime, setNightTime] = useState('22:00');

  const [changePinOpen, setChangePinOpen] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');

  const [tempPinInfo, setTempPinInfo] = useState<{ name: string; pin: string } | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  useEffect(() => {
    setRoomName(room.room_name);
    setStartDate(room.start_date);
    setRamadhanDaysInput(String(room.ramadhan_days));
  }, [room.room_name, room.start_date, room.ramadhan_days]);

  const formattedCode = formatRoomCodeDisplay(room.room_code);

  async function handleCopyInvite() {
    const url = buildRoomInviteUrl(room.room_code);
    try {
      await navigator.clipboard.writeText(url);
      onToast(ts.inviteCopiedToast(formattedCode));
    } catch {
      onToast(url);
    }
  }

  async function handleRoomSave(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(ramadhanDaysInput);
    const clampedDays =
      Number.isFinite(parsed) && parsed >= 1 ? Math.min(60, Math.round(parsed)) : room.ramadhan_days;
    setRamadhanDaysInput(String(clampedDays));
    await onUpdateRoom({ roomName, ramadhanDays: clampedDays, startDate });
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
    setCalendarOpen(false);
    onToast(ts.icsDownloadedToast);
  }

  async function handleResetPinClick(memberId: string) {
    const res = await onAdminResetPin(memberId);
    if (res) {
      setTempPinInfo({ name: res.display_name, pin: res.temp_pin });
    }
  }

  async function handleCopyTempPin() {
    if (!tempPinInfo) return;
    try {
      await navigator.clipboard.writeText(tempPinInfo.pin);
      onToast(ts.tempPinCopiedToast);
    } catch {
      onToast(tempPinInfo.pin);
    }
  }

  async function handleChangePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onChangeMyPin(oldPin, newPin);
    if (ok) {
      setOldPin('');
      setNewPin('');
      setChangePinOpen(false);
    }
  }

  const targetToRemove = members.find((m) => m.id === confirmRemoveId);

  return (
    <div className="space-y-5">
      {/* Appearance & Reading Pace */}
      <section className="space-y-2">
        <h2 className="px-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {ts.appearanceSection}
        </h2>
        <div className="mushaf-card rounded-3xl divide-y divide-[var(--border)] overflow-hidden">
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 text-[14px] font-semibold">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-[var(--gold)]" />
              ) : (
                <Sun className="w-4 h-4 text-[var(--gold)]" />
              )}
              {ts.themeLabel}
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-surface-soft)]">
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`min-h-[34px] px-3 rounded-lg text-[13px] font-semibold transition ${
                  theme === 'light'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {ts.themeLight}
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`min-h-[34px] px-3 rounded-lg text-[13px] font-semibold transition ${
                  theme === 'dark'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {ts.themeDark}
              </button>
            </div>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 text-[14px] font-semibold">
              <Globe className="w-4 h-4 text-[var(--accent)]" />
              {ts.langLabel}
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-surface-soft)]">
              <button
                type="button"
                onClick={() => onChangeLang('ms')}
                className={`min-h-[34px] px-3 rounded-lg text-[13px] font-semibold transition ${
                  lang === 'ms'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                BM
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`min-h-[34px] px-3 rounded-lg text-[13px] font-semibold transition ${
                  lang === 'en'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div className="px-4 py-3.5 space-y-2">
            <p className="text-[13px] font-semibold text-[var(--text-secondary)]">
              {ts.speedLabel}
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-surface-soft)]">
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
                  className={`min-h-[36px] rounded-lg text-[12px] font-semibold transition ${
                    readingSpeed === id
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Circle & Calendar Reminder */}
      <section className="space-y-2">
        <h2 className="px-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {ts.roomSection}
        </h2>
        <div className="mushaf-card rounded-3xl divide-y divide-[var(--border)] overflow-hidden">
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-serif-display text-[20px] font-semibold truncate">
                  {room.room_name}
                </h3>
                {room.is_locked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold-border)] shrink-0">
                    <Lock className="w-3 h-3" />
                    {ts.lockedBadge}
                  </span>
                )}
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
                {ts.roomCodeLabel(formattedCode, room.ramadhan_days)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/25 text-[var(--accent)] text-[12px] font-semibold flex items-center gap-1.5 shrink-0"
            >
              <Link2 className="w-3.5 h-3.5" />
              {ts.copyInviteBtn}
            </button>
          </div>

          <div className="p-4 space-y-2.5">
            <p className="text-[13px] font-semibold text-[var(--text-secondary)]">
              {ts.targetLabel}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={busy}
                  onClick={() => onSaveTargetKhatam(n)}
                  className={`min-h-[44px] rounded-xl border text-[13px] font-semibold transition ${
                    me.target_khatam === n
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[var(--bg-input)] border-[var(--border)] text-[var(--text-primary)]'
                  }`}
                >
                  {ts.targetOption(n)}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCalendarOpen(true)}
            className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-surface-soft)] transition"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                <CalendarPlus className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold truncate">
                  {ts.calendarRowTitle}
                </span>
                <span className="block text-[12px] text-[var(--text-muted)] truncate">
                  {ts.calendarRowSub}
                </span>
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          </button>
        </div>
      </section>

      {/* Admin Controls + Reset PIN */}
      {me.role === 'admin' && (
        <section className="space-y-2">
          <h2 className="px-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {ts.adminSection}
          </h2>
          <div className="mushaf-card rounded-3xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[var(--gold-soft)] text-[var(--gold)] flex items-center justify-center shrink-0 mt-0.5">
                  <Lock className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-[14px] font-semibold">{ts.lockRoomTitle}</h3>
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
                className={`w-[50px] h-[30px] rounded-full p-0.5 transition-colors shrink-0 ${
                  room.is_locked ? 'bg-[var(--gold)]' : 'bg-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`block w-[26px] h-[26px] rounded-full bg-white shadow-sm transition-transform ${
                    room.is_locked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <form onSubmit={handleRoomSave} className="space-y-3">
              <div>
                <label
                  htmlFor="settings-room-name"
                  className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1"
                >
                  {ts.roomNameLabel}
                </label>
                <input
                  id="settings-room-name"
                  type="text"
                  required
                  autoComplete="off"
                  minLength={2}
                  maxLength={40}
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)]"
                />
              </div>
              <div className="grid grid-cols-5 gap-3">
                <div className="col-span-3 min-w-0">
                  <label
                    htmlFor="settings-start-date"
                    className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    {ts.startDateLabel}
                  </label>
                  <input
                    id="settings-start-date"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full min-w-0 max-w-full h-[46px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] appearance-none"
                  />
                </div>
                <div className="col-span-2 min-w-0">
                  <label
                    htmlFor="settings-days"
                    className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    {ts.daysLabel}
                  </label>
                  <input
                    id="settings-days"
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
                        String(Number.isFinite(n) && n >= 1 ? Math.min(60, Math.round(n)) : room.ramadhan_days)
                      );
                    }}
                    className="w-full min-w-0 h-[46px] px-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] rounded-xl bg-[var(--accent)] text-white text-[13px] font-semibold"
              >
                {ts.saveRoomBtn}
              </button>
            </form>

            {members.length > 1 && (
              <div className="pt-4 border-t border-[var(--border)]">
                <p className="text-[13px] font-semibold text-[var(--text-secondary)] mb-2.5">
                  {ts.manageMembersLabel}
                </p>
                <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] overflow-hidden">
                  {members
                    .filter((m) => m.id !== me.id)
                    .map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 bg-[var(--bg-input)] px-3.5 py-2.5"
                      >
                        <span className="text-[14px] font-medium truncate">{m.display_name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleResetPinClick(m.id)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-[var(--gold-soft)] border border-[var(--gold-border)] text-[var(--gold)] text-[12px] font-semibold flex items-center gap-1"
                          >
                            <KeyRound className="w-3 h-3" />
                            {ts.resetPinBtn}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmRemoveId(m.id)}
                            aria-label={`${ts.removeBtn} ${m.display_name}`}
                            className="w-[34px] h-[34px] rounded-lg text-[var(--danger)] hover:bg-[var(--danger-soft)] flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Security & Account */}
      <section className="space-y-2">
        <h2 className="px-1 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {ts.securitySection}
        </h2>
        <div className="mushaf-card rounded-3xl divide-y divide-[var(--border)] overflow-hidden">
          <button
            type="button"
            onClick={() => setChangePinOpen(true)}
            className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-surface-soft)] transition"
          >
            <span className="flex items-center gap-3 text-[14px] font-semibold">
              <span className="w-9 h-9 rounded-xl bg-[var(--gold-soft)] text-[var(--gold)] flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </span>
              {ts.changePinRowTitle}
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmLogoutAll(true)}
            className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-surface-soft)] transition"
          >
            <span className="flex items-center gap-3 text-[14px] font-semibold">
              <span className="w-9 h-9 rounded-xl bg-[var(--bg-surface-soft)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" />
              </span>
              {ts.logoutAllBtn}
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
          </button>

          {!isEnvSupabaseConfigured() && (
            <button
              type="button"
              onClick={onOpenSupabaseSetup}
              className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-surface-soft)] transition"
            >
              <span className="flex items-center gap-3 text-[14px] font-semibold">
                <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4" />
                </span>
                {ts.manageSupabaseBtn}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
            </button>
          )}

          <div className="px-4 py-3 flex items-center gap-2 text-[12px] text-[var(--text-muted)]">
            <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span>{ts.securityBadgeDesc}</span>
          </div>
        </div>
      </section>

      {/* Sign Out Current Device */}
      <button
        type="button"
        disabled={busy}
        onClick={onLogout}
        className="w-full min-h-[50px] rounded-2xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] text-[var(--danger)] font-semibold text-[14px] flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" />
        {ts.logoutBtn(me.display_name)}
      </button>

      {/* SHEET: Calendar Reminders (.ics) */}
      {calendarOpen && (
        <ModalPortal onClose={() => setCalendarOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-sheet-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setCalendarOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
            <div className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-4">
              <div className="flex items-center justify-between">
                <h3 id="calendar-sheet-title" className="font-serif-display text-[22px] font-semibold">
                  {ts.calendarSheetTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setCalendarOpen(false)}
                  aria-label={closeAria}
                  className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-surface-soft)] text-[var(--text-secondary)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                {ts.calendarDesc}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label
                    htmlFor="settings-morning-time"
                    className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    {ts.morningLabel}
                  </label>
                  <input
                    id="settings-morning-time"
                    type="time"
                    value={morningTime}
                    onChange={(e) => setMorningTime(e.target.value)}
                    className="w-full min-w-0 max-w-full h-[46px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] appearance-none"
                  />
                </div>
                <div className="min-w-0">
                  <label
                    htmlFor="settings-night-time"
                    className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    {ts.nightLabel}
                  </label>
                  <input
                    id="settings-night-time"
                    type="time"
                    value={nightTime}
                    onChange={(e) => setNightTime(e.target.value)}
                    className="w-full min-w-0 max-w-full h-[46px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] appearance-none"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleExportCalendar}
                className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] text-white text-[14px] font-semibold flex items-center justify-center gap-2"
              >
                <CalendarPlus className="w-4 h-4" />
                {ts.downloadIcsBtn}
              </button>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* SHEET: Admin Temp PIN Result */}
      {tempPinInfo && (
        <ModalPortal onClose={() => setTempPinInfo(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="temp-pin-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setTempPinInfo(null);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
            <div className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-4 text-center">
              <h3 id="temp-pin-title" className="font-serif-display text-[22px] font-semibold">
                {ts.tempPinTitle(tempPinInfo.name)}
              </h3>
              <div className="rounded-2xl bg-[var(--gold-soft)] border border-[var(--gold-border)] py-5">
                <p className="font-serif-display text-[48px] leading-none font-semibold tracking-[0.25em] text-[var(--gold)] tabular-nums">
                  {tempPinInfo.pin}
                </p>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                {ts.tempPinBody}
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyTempPin}
                  className="flex-1 min-h-[48px] rounded-xl bg-[var(--accent)] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-4 h-4" />
                  {ts.tempPinCopyBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setTempPinInfo(null)}
                  className="min-h-[48px] px-5 rounded-xl border border-[var(--border)] text-[14px] font-semibold"
                >
                  {ts.doneBtn}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* SHEET: Change My PIN */}
      {changePinOpen && (
        <ModalPortal onClose={() => setChangePinOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-pin-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setChangePinOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
            <form
              onSubmit={handleChangePinSubmit}
              className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 id="change-pin-title" className="font-serif-display text-[22px] font-semibold">
                  {ts.changePinSheetTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setChangePinOpen(false)}
                  aria-label={closeAria}
                  className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--bg-surface-soft)] text-[var(--text-secondary)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div>
                <label
                  htmlFor="settings-old-pin"
                  className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1"
                >
                  {ts.oldPinLabel}
                </label>
                <input
                  id="settings-old-pin"
                  type="password"
                  autoComplete="current-password"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  pattern="[0-9]{4,6}"
                  value={oldPin}
                  onChange={(e) => setOldPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-center tracking-widest"
                />
              </div>
              <div>
                <label
                  htmlFor="settings-new-pin"
                  className="block text-[13px] font-semibold text-[var(--text-secondary)] mb-1"
                >
                  {ts.newPinLabel}
                </label>
                <input
                  id="settings-new-pin"
                  type="password"
                  autoComplete="new-password"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  pattern="[0-9]{4,6}"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] text-center tracking-widest"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] text-white text-[14px] font-semibold"
              >
                {ts.changePinSubmit}
              </button>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* Confirm Remove Member */}
      {targetToRemove && (
        <ModalPortal onClose={() => setConfirmRemoveId(null)}>
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmRemoveId(null);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
            <div className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-4">
              <h3 className="font-serif-display text-[22px] font-semibold">
                {ts.confirmRemoveTitle(targetToRemove.display_name)}
              </h3>
              <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
                {ts.confirmRemoveBody}
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmRemoveId(null)}
                  className="flex-1 min-h-[48px] rounded-xl border border-[var(--border)] font-semibold text-[14px]"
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
        </ModalPortal>
      )}

      {/* Confirm Logout All Devices */}
      {confirmLogoutAll && (
        <ModalPortal onClose={() => setConfirmLogoutAll(false)}>
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmLogoutAll(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          >
            <div className="w-full max-w-[440px] mushaf-sheet rounded-t-3xl sm:rounded-3xl p-6 safe-bottom space-y-4">
              <h3 className="font-serif-display text-[22px] font-semibold">
                {ts.confirmLogoutAllTitle}
              </h3>
              <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
                {ts.confirmLogoutAllBody}
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmLogoutAll(false)}
                  className="flex-1 min-h-[48px] rounded-xl border border-[var(--border)] font-semibold text-[14px]"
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
        </ModalPortal>
      )}
    </div>
  );
}
