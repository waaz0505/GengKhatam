import type { PaceStrategy, ReadingSpeed } from '../types';

export type Lang = 'ms' | 'en';
export type ThemeMode = 'light' | 'dark';

const LANG_KEY = 'gk_lang_v1';
const THEME_KEY = 'gk_theme_v1';
const PACE_KEY = 'gk_pace_strategy_v1';
const SPEED_KEY = 'gk_reading_speed_v1';
const GUIDE_KEY = 'gk_guide_seen_v2';

export function loadLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'ms') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'ms';
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore storage errors
  }
  document.documentElement.lang = lang;
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function applyTheme(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0B1413' : '#0F5C52');
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
  applyTheme(theme);
}

export function loadPaceStrategy(): PaceStrategy {
  try {
    const saved = localStorage.getItem(PACE_KEY);
    if (saved === 'even' || saved === 'weekend') return saved;
  } catch {
    // Ignore
  }
  return 'even';
}

export function savePaceStrategy(strategy: PaceStrategy): void {
  try {
    localStorage.setItem(PACE_KEY, strategy);
  } catch {
    // Ignore
  }
}

export function loadReadingSpeed(): ReadingSpeed {
  try {
    const saved = localStorage.getItem(SPEED_KEY);
    if (saved === 'slow' || saved === 'medium' || saved === 'fast') return saved;
  } catch {
    // Ignore
  }
  return 'medium';
}

export function saveReadingSpeed(speed: ReadingSpeed): void {
  try {
    localStorage.setItem(SPEED_KEY, speed);
  } catch {
    // Ignore
  }
}

export function loadGuideSeen(): boolean {
  try {
    return localStorage.getItem(GUIDE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveGuideSeen(): void {
  try {
    localStorage.setItem(GUIDE_KEY, '1');
  } catch {
    // Ignore
  }
}

export const TRANSLATIONS = {
  ms: {
    brandSubtitle: 'Penjejak Khatam & Tadarus Al-Quran',
    loading: 'Sedang memuatkan GengKhatam...',
    loadErrorTitle: 'Tidak Dapat Menyambung',
    retryBtn: 'Cuba Semula',
    signOutBtn: 'Log Keluar',
    nav: {
      khatam: 'Bacaan',
      geng: 'Kumpulan',
      tadarus: 'Tadarus',
      settings: 'Tetapan',
    },
    header: {
      syncAria: 'Segerakkan data terkini',
      themeLightAria: 'Tukar ke Mod Cerah',
      themeDarkAria: 'Tukar ke Mod Gelap',
      langSwitchAria: 'Tukar bahasa',
    },
    offline: {
      offlineIdle: 'Mod luar talian · Bacaan & tadarus disimpan pada peranti',
      offlinePending: (n: number) => `Luar talian · ${n} perubahan akan diselaraskan automatik`,
      syncingPending: (n: number) => `Menyelaraskan ${n} perubahan tertunda...`,
      syncNowBtn: 'Selaras',
    },
    auth: {
      tabEnter: 'Masuk Bilik',
      tabCreate: 'Cipta Bilik',
      existingMember: 'Log Masuk',
      newMember: 'Daftar Baharu',
      existingHint: 'Untuk ahli yang sudah mendaftar dalam bilik ini.',
      newHint: 'Kali pertama sertai? Masukkan Kod Bilik dan cipta PIN anda.',
      roomNameLabel: 'Nama Kumpulan',
      roomNamePlaceholder: 'Contoh: Khatam Keluarga',
      roomCodeLabel: 'Kod Bilik',
      roomCodePlaceholder: 'Contoh: KHT-482',
      regenCodeAria: 'Jana kod bilik baharu',
      startDateLabel: 'Tarikh Mula',
      daysLabel: 'Jumlah Hari',
      displayNameLabel: 'Nama Panggilan',
      displayNamePlaceholder: 'Contoh: Hafiz',
      pinLabel: 'PIN Peribadi (4–6 digit)',
      forgotPinHint: 'Terlupa PIN? Minta pentadbir bilik untuk Reset PIN.',
      submitCreate: 'Cipta Bilik & Mula',
      submitJoin: 'Daftar & Masuk',
      submitLogin: 'Log Masuk',
      submitting: 'Sedang diproses...',
      securityNote: 'PIN anda disulitkan (bcrypt) dan tidak boleh dilihat sesiapa.',
      setupRequiredTitle: 'Sambungan Pangkalan Data Diperlukan',
      setupRequiredBody:
        'Masukkan Project URL dan anon key Supabase anda untuk mengaktifkan penyelarasan bilik.',
      setupRequiredBtn: 'Konfigurasi Supabase',
      manageSupabaseLink: 'Urus Sambungan Supabase',
      errNotConfigured:
        'Supabase belum dikonfigurasi. Sila tekan "Konfigurasi Supabase".',
      errRoomCode: 'Kod bilik hendaklah 4 hingga 16 huruf atau nombor.',
      errPin: 'PIN hendaklah terdiri daripada 4 hingga 6 digit nombor.',
      errGeneric: 'Permintaan tidak dapat diselesaikan. Sila semak maklumat anda.',
    },
    guide: {
      title: 'Panduan Ringkas',
      step1: 'Tekan +4 Muka Surat setiap selesai satu waktu solat.',
      step2: 'Pantau kemajuan bersama di tab Kumpulan & kongsi ke WhatsApp.',
      step3: 'Agih 30 juzuk secara adil bersama ahli di tab Tadarus.',
      dismiss: 'Faham',
    },
    khatam: {
      dayOf: (cur: number, total: number) => `Hari ${cur} / ${total}`,
      daysUntilStart: (days: number) => `${days} hari lagi`,
      pagesUnit: 'Muka Surat',
      notStarted: 'Sedia untuk memulakan bacaan',
      juzukSurah: (juzuk: number, surah: string) => `Juzuk ${juzuk} · Surah ${surah}`,
      targetMultiplier: (n: number) => `Sasaran ${n}× khatam`,
      progressLabel: 'Kemajuan Mushaf',
      todayStripLabel: 'Sasaran Hari Ini',
      todayStripValue: (pages: number, mins: number) => `${pages} m/s · ~${mins} min`,
      todayStripUdzur: 'Tempoh Rehat · 0 m/s hari ini',
      todayStripDone: 'Alhamdulillah, Khatam 604 m/s!',
      planBtn: 'Pelan',
      planSheetTitle: 'Pelan Bacaan & Catch-Up',
      planUdzurNotice: (resumePages: number, activeDays: number) =>
        `Hari ini dalam tempoh rehat. Bila sambung nanti: ~${resumePages} m/s sehari (baki ${activeDays} hari aktif).`,
      planCatchUpAlert: (behind: number) =>
        `Anda tertinggal ${behind} muka surat daripada jadual. Tambah sedikit hari ini.`,
      planAheadNote: 'Prestasi anda berada di hadapan jadual. Kekalkan momentum ini.',
      planMeta: (days: number, left: number) => `Baki ${days} hari · ${left} muka surat lagi`,
      planEstimate: (totalMin: number, perSolatPages: number, perSolatMin: number) =>
        `Anggaran ~${totalMin} minit sehari (~${perSolatPages} m/s / ~${perSolatMin} minit setiap solat)`,
      paceEven: 'Rentak Sekata',
      paceWeekend: 'Boost Hujung Minggu',
      paceWeekendDetail: (weekday: number, weekend: number) =>
        `Isnin–Jumaat: ${weekday} m/s · Sabtu–Ahad: ${weekend} m/s`,
      primaryBtnTitle: '+ 4 Muka Surat',
      primaryBtnSub: 'Satu Waktu Solat',
      dockMinusOne: '-1 m/s',
      dockPlusOne: '+1 m/s',
      dockSurah: 'Surah',
      dockMushaf: 'Mushaf',
      dockShare: 'Kongsi',
      minusOneAria: 'Undur 1 muka surat',
      plusOneAria: 'Tambah 1 muka surat',
      shareCardTitle: 'Kad Pencapaian',
      shareCardDownload: 'Muat Turun / Kongsi (PNG)',
      shareCardSharedToast: 'Kad pencapaian sedia dikongsi.',
      shareCardSavedToast: 'Kad pencapaian telah dimuat turun.',
      solatTitle: 'Rekod 5 Waktu Solat',
      solatSubtitle: 'Setiap tanda mengemas kini 4 muka surat secara automatik.',
      solatLabels: {
        subuh: 'Subuh',
        zohor: 'Zohor',
        asar: 'Asar',
        maghrib: 'Maghrib',
        isyak: 'Isyak',
      },
      rowIstiqamah: 'Peta Istiqamah 30 Hari',
      rowIstiqamahValue: (streak: number) => `${streak} hari`,
      istiqamahSheetTitle: 'Peta Istiqamah',
      istiqamahStreak: (n: number) => `${n} hari berturut-turut`,
      istiqamahSummary: (done: number, total: number) => `${done} daripada ${total} hari direkodkan`,
      legendDone: 'Direkod',
      legendUdzur: 'Udzur',
      legendMissed: 'Terlepas',
      legendUpcoming: 'Akan Datang',
      rowBookmark: 'Penanda Terakhir',
      rowBookmarkEmpty: 'Tambah nota',
      bookmarkSheetTitle: 'Penanda Terakhir',
      bookmarkPlaceholder: 'Contoh: Al-Baqarah ayat 142',
      saveBtn: 'Simpan',
      udzurTitle: 'Tempoh Rehat (Udzur)',
      udzurSubtitle: 'Dikecualikan daripada kiraan jadual',
      udzurDaysLabel: 'Bilangan hari rehat',
      decUdzurAria: 'Kurangkan hari rehat',
      incUdzurAria: 'Tambah hari rehat',
      udzurActiveBadge: 'Aktif',
      udzurSetBtn: 'Atur',
      udzurRangeActiveSub: (range: string, days: number) => `Sedang berehat · ${range} (${days} hari)`,
      udzurRangeSavedSub: (range: string, days: number) => `${range} (${days} hari direkodkan)`,
      udzurSheetTitle: 'Kalendar Tempoh Rehat (Udzur)',
      udzurSheetHint:
        'Pilih tarikh mula dan tarikh tamat (maksimum 15 hari). Jika habis awal atau lambat, anda boleh ubah bila-bila masa.',
      udzurMaxCapHint: 'Maksimum 15 hari rehat dipilih.',
      udzurWeekdays: ['Is', 'Se', 'Ra', 'Kh', 'Ju', 'Sa', 'Ah'],
      udzurPreviewSummary: (range: string, days: number) => `${range} · ${days} hari`,
      udzurPreviewImpact: (activeDays: number, resumePages: number) =>
        `Baki ${activeDays} hari aktif · Sasaran ~${resumePages} m/s sehari`,
      udzurEndEarlyBtn: 'Tamat Rehat Awal (Mula Baca Hari Ini)',
      udzurExtendOneBtn: '+1 Hari Rehat',
      udzurClearBtn: 'Padam',
      udzurSaveBtn: 'Simpan Tempoh Rehat',
      udzurEndedEarlyToast: (days: number) =>
        days > 0
          ? `Tempoh rehat ditamatkan awal (${days} hari direkodkan).`
          : 'Tempoh rehat dibatalkan.',
      udzurSavedToast: 'Tempoh rehat dikemas kini dan diselaraskan.',
      udzurExtendedToast: (days: number) => `Tempoh rehat dilanjutkan kepada ${days} hari.`,
      udzurClearedToast: 'Rekod tempoh rehat telah dipadam.',
      pickerTitle: 'Pilih Muka Surat atau Surah',
      pickerPageLabel: 'Nombor Muka Surat (0–604)',
      pickerApplyBtn: 'Tetapkan',
      pickerPreview: (juzuk: number, surah: string) => `Juzuk ${juzuk} · Surah ${surah}`,
      pickerSurahLabel: 'Lompat ke Permulaan Surah',
      pickerGoBtn: 'Pergi',
      undoOneBtn: 'Undur 1 muka surat',
      closeAria: 'Tutup dialog',
    },
    geng: {
      collectiveEyebrow: 'Pencapaian Kolektif',
      collectiveUnit: (count: string) => `${count}× Khatam Bersama`,
      collectiveProgressLabel: 'Menuju Khatam Seterusnya',
      summaryPages: 'Jumlah m/s',
      summaryMembers: 'Ahli',
      summaryOnTrack: 'On-Track',
      shareWhatsapp: 'Kongsi WhatsApp',
      copyInviteBtn: 'Pautan Jemputan',
      inviteCopiedToast: 'Pautan jemputan disalin! Hantar terus ke WhatsApp.',
      membersHeading: (count: number) => `Kemajuan Ahli (${count})`,
      sortHint: 'Susunan abjad',
      youBadge: 'Anda',
      adminBadge: 'Pentadbir',
      notStarted: 'Belum bermula',
      memberProgress: (juzuk: number, page: number, surah: string) =>
        `Juzuk ${juzuk} · m/s ${page} (${surah})`,
      remindBtn: 'Ingatkan',
      remindMsg: (name: string, page: number, total: number) =>
        `Assalamualaikum ${name}, marilah kita meneruskan bacaan hari ini (kemajuan semasa: muka surat ${page}/${total}). Semoga dipermudahkan dan istiqamah hingga khatam.`,
      copiedToast: 'Ringkasan telah disalin ke papan klip.',
      copyFailedToast: 'Tidak dapat menyalin secara automatik.',
    },
    tadarus: {
      eyebrow: 'Tadarus 30 Juzuk',
      roundHeading: (round: number) => `Pusingan ${round}`,
      roundProgress: (done: number, active: number) =>
        `${done}/30 selesai · ${active} sedang dibaca`,
      newRoundBtn: 'Pusingan Baharu',
      allDoneBanner: (round: number) =>
        `Alhamdulillah, kesemua 30 juzuk Pusingan ${round} telah selesai.`,
      filters: {
        all: 'Semua',
        available: 'Tersedia',
        in_progress: 'Dibaca',
        completed: 'Selesai',
      },
      emptyFilter: 'Tiada juzuk dalam kategori ini buat masa ini.',
      juzukTitle: (n: number) => `Juzuk ${n}`,
      statusAvailable: 'Tersedia',
      statusMine: 'Pilihan Anda',
      statusTaken: 'Dibaca',
      modalPageRange: (range: string, start: number, end: number) =>
        `${range} · m/s ${start}–${end}`,
      modalStatusLabel: 'Status:',
      modalStatusAvailable: 'Belum dipilih oleh mana-mana ahli',
      modalStatusInProgress: (name: string) => `Sedang dibaca oleh ${name}`,
      modalStatusCompleted: (name: string) => `Selesai oleh ${name}`,
      claimBtn: (n: number) => `Pilih Juzuk ${n}`,
      openMushafBtn: (page: number) => `Buka Mushaf (m/s ${page})`,
      completeBtn: 'Tandakan Selesai',
      releaseBtn: 'Lepaskan Juzuk',
      reopenBtn: 'Buka Semula',
      ownerOnlyNote:
        'Hanya ahli yang memilih juzuk ini atau pentadbir boleh mengemas kini status.',
      confirmRoundTitle: (nextRound: number) => `Mulakan Pusingan ${nextRound}?`,
      confirmRoundBody: (nextRound: number) =>
        `Kesemua 30 juzuk baharu akan dibuka untuk Pusingan ${nextRound}. Rekod lama kekal tersimpan.`,
      cancelBtn: 'Batal',
      confirmRoundBtn: 'Ya, Mulakan',
    },
    settings: {
      appearanceSection: 'Paparan & Bacaan',
      themeLabel: 'Mod Warna',
      themeLight: 'Cerah',
      themeDark: 'Gelap',
      langLabel: 'Bahasa',
      speedLabel: 'Kelajuan Bacaan',
      speedSlow: 'Perlahan',
      speedMedium: 'Sederhana',
      speedFast: 'Laju',
      roomSection: 'Kumpulan & Peringatan',
      roomCodeLabel: (code: string, days: number) => `Kod Bilik: ${code} · ${days} hari`,
      copyInviteBtn: 'Salin Pautan',
      inviteCopiedToast: (code: string) => `Pautan jemputan bilik ${code} disalin.`,
      targetLabel: 'Sasaran Khatam Peribadi',
      targetOption: (n: number) => `${n}× Khatam`,
      calendarRowTitle: 'Peringatan Kalendar Telefon (.ics)',
      calendarRowSub: 'Import ke Apple / Google Calendar',
      calendarSheetTitle: 'Peringatan Kalendar',
      calendarDesc:
        'Jana fail .ics untuk Apple Calendar atau Google Calendar supaya telefon mengingatkan anda setiap hari.',
      morningLabel: 'Sesi Pagi',
      nightLabel: 'Sesi Malam',
      downloadIcsBtn: 'Muat Turun Fail Kalendar (.ics)',
      icsDownloadedToast: 'Fail kalendar dimuat turun. Buka fail untuk menambah peringatan.',
      adminSection: 'Pentadbir Bilik',
      lockRoomTitle: 'Kunci Pendaftaran Baharu',
      lockRoomDesc: 'Ahli baharu tidak boleh mendaftar selagi dikunci.',
      lockedBadge: 'Dikunci',
      roomNameLabel: 'Nama Kumpulan',
      startDateLabel: 'Tarikh Mula',
      daysLabel: 'Jumlah Hari',
      saveRoomBtn: 'Simpan Tetapan Bilik',
      manageMembersLabel: 'Senarai Ahli (maks. 30)',
      resetPinBtn: 'Reset PIN',
      removeBtn: 'Keluarkan',
      tempPinTitle: (name: string) => `PIN Baharu untuk ${name}`,
      tempPinBody:
        'Serahkan PIN sementara ini kepada ahli tersebut. Mereka boleh menukarnya semula di menu Tetapan selepas log masuk.',
      tempPinCopyBtn: 'Salin PIN Sementara',
      tempPinCopiedToast: 'PIN sementara telah disalin.',
      doneBtn: 'Selesai',
      securitySection: 'Keselamatan & Akaun',
      changePinRowTitle: 'Tukar PIN Saya',
      changePinSheetTitle: 'Tukar PIN Peribadi',
      oldPinLabel: 'PIN Semasa',
      newPinLabel: 'PIN Baharu (4–6 digit)',
      changePinSubmit: 'Simpan PIN Baharu',
      securityBadgeDesc: 'Dilindungi RLS DENY-ALL, bcrypt & sesi SHA-256.',
      manageSupabaseBtn: 'Urus Sambungan Supabase',
      logoutAllBtn: 'Log Keluar Semua Peranti',
      logoutBtn: (name: string) => `Log Keluar (${name})`,
      confirmRemoveTitle: (name: string) => `Keluarkan ${name}?`,
      confirmRemoveBody:
        'Sesi ahli ini akan ditamatkan dan sebarang juzuk tadarus yang belum selesai akan dibuka semula.',
      confirmRemoveBtn: 'Ya, Keluarkan',
      confirmLogoutAllTitle: 'Log keluar semua peranti?',
      confirmLogoutAllBody:
        'Semua sesi aktif akaun anda di telefon atau pelayar lain akan ditamatkan serta-merta.',
      confirmLogoutAllBtn: 'Ya, Tamatkan Semua',
    },
    supabaseModal: {
      title: 'Konfigurasi Supabase',
      warningLead: 'Peringatan Keselamatan:',
      warningBody:
        'Masukkan hanya Project URL dan anon/publishable key. Jangan gunakan service_role key.',
      envNotice: 'Aplikasi telah dikonfigurasi melalui pemboleh ubah persekitaran.',
      urlLabel: 'Project URL Supabase',
      keyLabel: 'Anon / Publishable Key',
      removeBtn: 'Padam',
      saveBtn: 'Simpan Konfigurasi',
    },
    toasts: {
      supabaseUpdated: 'Konfigurasi Supabase dikemas kini.',
      roomUpdated: 'Tetapan bilik berjaya dikemas kini.',
      roomLocked: 'Pendaftaran bilik telah dikunci.',
      roomUnlocked: 'Pendaftaran bilik telah dibuka semula.',
      pinChanged: 'PIN anda berjaya ditukar.',
      memberRemoved: 'Ahli telah dikeluarkan.',
      loggedOutAll: 'Semua sesi peranti telah ditamatkan.',
      juzukClaimed: (n: number) => `Juzuk ${n} telah dipilih.`,
      juzukCompleted: (n: number) => `Alhamdulillah, Juzuk ${n} ditandakan selesai.`,
      juzukReleased: (n: number) => `Juzuk ${n} telah dilepaskan.`,
      newRoundStarted: (r: number) => `Pusingan ${r} telah dimulakan.`,
      bookmarkSaved: 'Penanda terakhir telah disimpan.',
      errSaveProgress: 'Gagal menyimpan bacaan.',
      errTadarus: 'Gagal mengemas kini status tadarus.',
      errNewRound: 'Gagal memulakan pusingan baharu.',
      errUpdateRoom: 'Gagal mengemas kini tetapan bilik.',
      errRemoveMember: 'Gagal mengeluarkan ahli.',
      errSecurityAction: 'Gagal mengemas kini tetapan keselamatan.',
      errPinReset: 'Gagal menetapkan semula PIN ahli.',
      errPinChange: 'Gagal menukar PIN. Semak PIN semasa anda.',
      errSync: 'Gagal menyegerakkan data terkini.',
      savedOffline: 'Disimpan luar talian. Akan diselaraskan secara automatik bila internet kembali.',
      offlineSynced: (n: number) => `${n} perubahan luar talian berjaya diselaraskan.`,
      onlineRequired: 'Tindakan ini memerlukan sambungan internet.',
    },
  },
  en: {
    brandSubtitle: 'Quran Khatam & Tadarus Companion',
    loading: 'Loading GengKhatam...',
    loadErrorTitle: 'Unable to Connect',
    retryBtn: 'Try Again',
    signOutBtn: 'Sign Out',
    nav: {
      khatam: 'Reading',
      geng: 'Circle',
      tadarus: 'Tadarus',
      settings: 'Settings',
    },
    header: {
      syncAria: 'Synchronise latest data',
      themeLightAria: 'Switch to Light Mode',
      themeDarkAria: 'Switch to Dark Mode',
      langSwitchAria: 'Switch language',
    },
    offline: {
      offlineIdle: 'Offline mode · Reading & tadarus saved on device',
      offlinePending: (n: number) =>
        `Offline · ${n} change${n === 1 ? '' : 's'} queued to auto-sync`,
      syncingPending: (n: number) =>
        `Syncing ${n} pending change${n === 1 ? '' : 's'}...`,
      syncNowBtn: 'Sync',
    },
    auth: {
      tabEnter: 'Enter Room',
      tabCreate: 'Create Room',
      existingMember: 'Sign In',
      newMember: 'New Member',
      existingHint: 'For members who have already registered in this room.',
      newHint: 'First time here? Enter the Room Code and choose your PIN.',
      roomNameLabel: 'Circle Name',
      roomNamePlaceholder: 'Example: Family Khatam',
      roomCodeLabel: 'Room Code',
      roomCodePlaceholder: 'Example: KHT-482',
      regenCodeAria: 'Generate new room code',
      startDateLabel: 'Start Date',
      daysLabel: 'Total Days',
      displayNameLabel: 'Display Name',
      displayNamePlaceholder: 'Example: Hafiz',
      pinLabel: 'Personal PIN (4–6 digits)',
      forgotPinHint: 'Forgot your PIN? Ask the room admin to reset it.',
      submitCreate: 'Create Room & Begin',
      submitJoin: 'Register & Enter',
      submitLogin: 'Sign In',
      submitting: 'Please wait...',
      securityNote: 'Your PIN is hashed (bcrypt) and cannot be viewed by anyone.',
      setupRequiredTitle: 'Database Connection Required',
      setupRequiredBody:
        'Enter your Supabase Project URL and anon key to enable live room synchronisation.',
      setupRequiredBtn: 'Configure Supabase',
      manageSupabaseLink: 'Manage Supabase Connection',
      errNotConfigured:
        'Supabase is not configured yet. Select "Configure Supabase".',
      errRoomCode: 'Room code must contain 4 to 16 letters or numbers.',
      errPin: 'PIN must consist of 4 to 6 digits.',
      errGeneric: 'Unable to complete your request. Please verify your details.',
    },
    guide: {
      title: 'Quick Start',
      step1: 'Tap +4 Pages after completing each daily prayer.',
      step2: 'Track collective progress in Circle and share to WhatsApp.',
      step3: 'Coordinate all 30 juzuk together in Tadarus.',
      dismiss: 'Got It',
    },
    khatam: {
      dayOf: (cur: number, total: number) => `Day ${cur} / ${total}`,
      daysUntilStart: (days: number) => `${days} days left`,
      pagesUnit: 'Pages',
      notStarted: 'Ready to begin your recitation',
      juzukSurah: (juzuk: number, surah: string) => `Juzuk ${juzuk} · Surah ${surah}`,
      targetMultiplier: (n: number) => `Target ${n}× khatam`,
      progressLabel: 'Mushaf Progress',
      todayStripLabel: 'Today’s Goal',
      todayStripValue: (pages: number, mins: number) => `${pages} pages · ~${mins} min`,
      todayStripUdzur: 'Rest Period · 0 pages today',
      todayStripDone: 'Alhamdulillah, 604 pages completed!',
      planBtn: 'Plan',
      planSheetTitle: 'Reading Plan & Catch-Up',
      planUdzurNotice: (resumePages: number, activeDays: number) =>
        `You are on a rest period today. When resuming: ~${resumePages} pages/day (${activeDays} active days left).`,
      planCatchUpAlert: (behind: number) =>
        `You are ${behind} pages behind schedule. Catch up gently today.`,
      planAheadNote: 'Your reading pace is ahead of schedule.',
      planMeta: (days: number, left: number) => `${days} days left · ${left} pages remaining`,
      planEstimate: (totalMin: number, perSolatPages: number, perSolatMin: number) =>
        `Est. ~${totalMin} min/day (~${perSolatPages} pages / ~${perSolatMin} min per prayer)`,
      paceEven: 'Even Pace',
      paceWeekend: 'Weekend Boost',
      paceWeekendDetail: (weekday: number, weekend: number) =>
        `Mon–Fri: ${weekday} pages · Sat–Sun: ${weekend} pages`,
      primaryBtnTitle: '+ 4 Pages',
      primaryBtnSub: 'One Prayer Session',
      dockMinusOne: '-1 pg',
      dockPlusOne: '+1 pg',
      dockSurah: 'Surah',
      dockMushaf: 'Mushaf',
      dockShare: 'Share',
      minusOneAria: 'Undo 1 page',
      plusOneAria: 'Add 1 page',
      shareCardTitle: 'Milestone Card',
      shareCardDownload: 'Download / Share (PNG)',
      shareCardSharedToast: 'Milestone card ready to share.',
      shareCardSavedToast: 'Milestone card downloaded.',
      solatTitle: 'Five Daily Prayers',
      solatSubtitle: 'Each prayer logged updates 4 pages automatically.',
      solatLabels: {
        subuh: 'Fajr',
        zohor: 'Dhuhr',
        asar: 'Asr',
        maghrib: 'Maghrib',
        isyak: 'Isha',
      },
      rowIstiqamah: '30-Day Consistency Map',
      rowIstiqamahValue: (streak: number) => `${streak} days`,
      istiqamahSheetTitle: 'Consistency Map',
      istiqamahStreak: (n: number) => `${n}-day streak`,
      istiqamahSummary: (done: number, total: number) => `${done} of ${total} days recorded`,
      legendDone: 'Logged',
      legendUdzur: 'Rest',
      legendMissed: 'Missed',
      legendUpcoming: 'Upcoming',
      rowBookmark: 'Last Bookmark',
      rowBookmarkEmpty: 'Add note',
      bookmarkSheetTitle: 'Last Bookmark',
      bookmarkPlaceholder: 'Example: Al-Baqarah verse 142',
      saveBtn: 'Save',
      udzurTitle: 'Rest Period (Udzur)',
      udzurSubtitle: 'Excluded from schedule calculations',
      udzurDaysLabel: 'Number of rest days',
      decUdzurAria: 'Decrease rest days',
      incUdzurAria: 'Increase rest days',
      udzurActiveBadge: 'Active',
      udzurSetBtn: 'Set',
      udzurRangeActiveSub: (range: string, days: number) => `Resting · ${range} (${days}d)`,
      udzurRangeSavedSub: (range: string, days: number) => `${range} (${days} days recorded)`,
      udzurSheetTitle: 'Rest Period Calendar (Udzur)',
      udzurSheetHint:
        'Select start and end dates (max 15 days). Adjust anytime if it ends earlier or later.',
      udzurMaxCapHint: 'Capped at maximum 15 rest days.',
      udzurWeekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
      udzurPreviewSummary: (range: string, days: number) =>
        `${range} · ${days} ${days === 1 ? 'day' : 'days'}`,
      udzurPreviewImpact: (activeDays: number, resumePages: number) =>
        `${activeDays} active days left · ~${resumePages} pages/day`,
      udzurEndEarlyBtn: 'End Rest Early (Resume Today)',
      udzurExtendOneBtn: '+1 Rest Day',
      udzurClearBtn: 'Clear',
      udzurSaveBtn: 'Save Rest Period',
      udzurEndedEarlyToast: (days: number) =>
        days > 0
          ? `Rest period ended early (${days} ${days === 1 ? 'day' : 'days'} recorded).`
          : 'Rest period cancelled.',
      udzurSavedToast: 'Rest period updated and synced.',
      udzurExtendedToast: (days: number) => `Rest period extended to ${days} days.`,
      udzurClearedToast: 'Rest period cleared.',
      pickerTitle: 'Select Page or Surah',
      pickerPageLabel: 'Page Number (0–604)',
      pickerApplyBtn: 'Apply',
      pickerPreview: (juzuk: number, surah: string) => `Juzuk ${juzuk} · Surah ${surah}`,
      pickerSurahLabel: 'Jump to Start of Surah',
      pickerGoBtn: 'Go',
      undoOneBtn: 'Undo 1 page',
      closeAria: 'Close dialog',
    },
    geng: {
      collectiveEyebrow: 'Collective Progress',
      collectiveUnit: (count: string) => `${count}× Collective Khatam`,
      collectiveProgressLabel: 'Toward Next Khatam',
      summaryPages: 'Total Pages',
      summaryMembers: 'Members',
      summaryOnTrack: 'On Track',
      shareWhatsapp: 'WhatsApp Summary',
      copyInviteBtn: 'Invite Link',
      inviteCopiedToast: 'Invite link copied! Paste directly into WhatsApp.',
      membersHeading: (count: number) => `Member Progress (${count})`,
      sortHint: 'Alphabetical',
      youBadge: 'You',
      adminBadge: 'Admin',
      notStarted: 'Not started',
      memberProgress: (juzuk: number, page: number, surah: string) =>
        `Juzuk ${juzuk} · p. ${page} (${surah})`,
      remindBtn: 'Remind',
      remindMsg: (name: string, page: number, total: number) =>
        `Assalamualaikum ${name}, a gentle reminder to continue today's recitation (current: page ${page}/${total}). May it stay consistent until khatam.`,
      copiedToast: 'Summary copied to clipboard.',
      copyFailedToast: 'Unable to copy automatically.',
    },
    tadarus: {
      eyebrow: '30-Juzuk Tadarus',
      roundHeading: (round: number) => `Round ${round}`,
      roundProgress: (done: number, active: number) =>
        `${done}/30 done · ${active} in progress`,
      newRoundBtn: 'New Round',
      allDoneBanner: (round: number) =>
        `Alhamdulillah, all 30 juzuk for Round ${round} are complete.`,
      filters: {
        all: 'All',
        available: 'Open',
        in_progress: 'Active',
        completed: 'Done',
      },
      emptyFilter: 'No juzuk in this category right now.',
      juzukTitle: (n: number) => `Juzuk ${n}`,
      statusAvailable: 'Open',
      statusMine: 'Yours',
      statusTaken: 'Active',
      modalPageRange: (range: string, start: number, end: number) =>
        `${range} · p. ${start}–${end}`,
      modalStatusLabel: 'Status:',
      modalStatusAvailable: 'Available for any member to claim',
      modalStatusInProgress: (name: string) => `Currently being read by ${name}`,
      modalStatusCompleted: (name: string) => `Completed by ${name}`,
      claimBtn: (n: number) => `Claim Juzuk ${n}`,
      openMushafBtn: (page: number) => `Open Mushaf (p. ${page})`,
      completeBtn: 'Mark as Completed',
      releaseBtn: 'Release Juzuk',
      reopenBtn: 'Reopen',
      ownerOnlyNote:
        'Only the assigned member or room administrator may update this juzuk.',
      confirmRoundTitle: (nextRound: number) => `Begin Round ${nextRound}?`,
      confirmRoundBody: (nextRound: number) =>
        `A fresh set of 30 juzuk will open for Round ${nextRound}. Earlier records remain saved.`,
      cancelBtn: 'Cancel',
      confirmRoundBtn: 'Yes, Begin',
    },
    settings: {
      appearanceSection: 'Appearance & Reading',
      themeLabel: 'Theme',
      themeLight: 'Light',
      themeDark: 'Dark',
      langLabel: 'Language',
      speedLabel: 'Reading Pace',
      speedSlow: 'Calm',
      speedMedium: 'Steady',
      speedFast: 'Brisk',
      roomSection: 'Circle & Reminders',
      roomCodeLabel: (code: string, days: number) => `Room Code: ${code} · ${days} days`,
      copyInviteBtn: 'Copy Link',
      inviteCopiedToast: (code: string) => `Invite link for ${code} copied.`,
      targetLabel: 'Personal Khatam Goal',
      targetOption: (n: number) => `${n}× Khatam`,
      calendarRowTitle: 'Phone Calendar Reminders (.ics)',
      calendarRowSub: 'Import to Apple / Google Calendar',
      calendarSheetTitle: 'Calendar Reminders',
      calendarDesc:
        'Export an .ics file for Apple Calendar or Google Calendar for reliable daily reminders.',
      morningLabel: 'Morning Session',
      nightLabel: 'Evening Session',
      downloadIcsBtn: 'Download Calendar File (.ics)',
      icsDownloadedToast: 'Calendar file downloaded. Open it to add reminders.',
      adminSection: 'Room Administrator',
      lockRoomTitle: 'Lock New Registrations',
      lockRoomDesc: 'New members cannot register while locked.',
      lockedBadge: 'Locked',
      roomNameLabel: 'Circle Name',
      startDateLabel: 'Start Date',
      daysLabel: 'Total Days',
      saveRoomBtn: 'Save Room Settings',
      manageMembersLabel: 'Members (max. 30)',
      resetPinBtn: 'Reset PIN',
      removeBtn: 'Remove',
      tempPinTitle: (name: string) => `Temporary PIN for ${name}`,
      tempPinBody:
        'Share this temporary PIN with the member. They can change it in Settings after signing in.',
      tempPinCopyBtn: 'Copy Temporary PIN',
      tempPinCopiedToast: 'Temporary PIN copied.',
      doneBtn: 'Done',
      securitySection: 'Security & Account',
      changePinRowTitle: 'Change My PIN',
      changePinSheetTitle: 'Change Personal PIN',
      oldPinLabel: 'Current PIN',
      newPinLabel: 'New PIN (4–6 digits)',
      changePinSubmit: 'Save New PIN',
      securityBadgeDesc: 'Protected by RLS DENY-ALL, bcrypt & SHA-256 sessions.',
      manageSupabaseBtn: 'Manage Supabase Connection',
      logoutAllBtn: 'Sign Out All Devices',
      logoutBtn: (name: string) => `Sign Out (${name})`,
      confirmRemoveTitle: (name: string) => `Remove ${name}?`,
      confirmRemoveBody:
        'This member session will be revoked and any unfinished juzuk assignments will be released.',
      confirmRemoveBtn: 'Yes, Remove',
      confirmLogoutAllTitle: 'Sign out all devices?',
      confirmLogoutAllBody:
        'All active sessions for your account across every phone and browser will be revoked.',
      confirmLogoutAllBtn: 'Yes, Revoke All',
    },
    supabaseModal: {
      title: 'Supabase Configuration',
      warningLead: 'Security Notice:',
      warningBody:
        'Provide only the Project URL and anon/publishable key. Never use a service_role key.',
      envNotice: 'This app is already configured via environment variables.',
      urlLabel: 'Supabase Project URL',
      keyLabel: 'Anon / Publishable Key',
      removeBtn: 'Clear',
      saveBtn: 'Save Configuration',
    },
    toasts: {
      supabaseUpdated: 'Supabase configuration updated.',
      roomUpdated: 'Room settings updated.',
      roomLocked: 'Room registrations locked.',
      roomUnlocked: 'Room registrations unlocked.',
      pinChanged: 'Your PIN has been updated.',
      memberRemoved: 'Member removed.',
      loggedOutAll: 'All device sessions revoked.',
      juzukClaimed: (n: number) => `Juzuk ${n} assigned to you.`,
      juzukCompleted: (n: number) => `Alhamdulillah, Juzuk ${n} marked complete.`,
      juzukReleased: (n: number) => `Juzuk ${n} released.`,
      newRoundStarted: (r: number) => `Round ${r} started.`,
      bookmarkSaved: 'Last bookmark saved.',
      errSaveProgress: 'Unable to save progress.',
      errTadarus: 'Unable to update tadarus status.',
      errNewRound: 'Unable to start a new round.',
      errUpdateRoom: 'Unable to update room settings.',
      errRemoveMember: 'Unable to remove member.',
      errSecurityAction: 'Unable to update security setting.',
      errPinReset: 'Unable to reset member PIN.',
      errPinChange: 'Unable to change PIN. Verify your current PIN.',
      errSync: 'Unable to synchronise latest data.',
      savedOffline: 'Saved offline. Will auto-sync when back online.',
      offlineSynced: (n: number) =>
        `${n} offline change${n === 1 ? '' : 's'} synced.`,
      onlineRequired: 'This action requires an internet connection.',
    },
  },
} as const;
