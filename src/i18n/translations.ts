import type { PaceStrategy, ReadingSpeed } from '../types';

export type Lang = 'ms' | 'en';
export type ThemeMode = 'light' | 'dark';

const LANG_KEY = 'gk_lang_v1';
const THEME_KEY = 'gk_theme_v1';
const PACE_KEY = 'gk_pace_strategy_v1';
const SPEED_KEY = 'gk_reading_speed_v1';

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
    meta.setAttribute('content', theme === 'dark' ? '#0C1411' : '#0F4C3A');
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

export const TRANSLATIONS = {
  ms: {
    brandSubtitle: 'Penjejak Khatam & Tadarus Al-Quran',
    loading: 'Sedang memuatkan GengKhatam...',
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
    auth: {
      tabEnter: 'Masuk Bilik',
      tabCreate: 'Cipta Bilik',
      firstTimeToggle: 'Kali pertama menyertai bilik ini',
      firstTimeHint: 'Aktifkan jika anda belum mendaftar nama di dalam bilik ini.',
      roomNameLabel: 'Nama Kumpulan',
      roomNamePlaceholder: 'Contoh: Kumpulan Khatam Keluarga',
      roomCodeLabel: 'Kod Bilik',
      roomCodePlaceholder: 'Contoh: KHATAM27',
      roomSecretLabel: 'Kata Laluan Bilik',
      roomSecretPlaceholder: 'Minimum 4 aksara',
      startDateLabel: 'Tarikh Mula',
      daysLabel: 'Jumlah Hari',
      displayNameLabel: 'Nama Panggilan',
      displayNamePlaceholder: 'Contoh: Hafiz',
      pinLabel: 'PIN Peribadi (4–6 digit)',
      submitCreate: 'Cipta Bilik & Mula',
      submitJoin: 'Daftar & Sertai Bilik',
      submitLogin: 'Log Masuk',
      submitting: 'Sedang diproses...',
      securityNote: 'PIN dan kata laluan bilik disulitkan (bcrypt).',
      setupRequiredTitle: 'Sambungan Pangkalan Data Diperlukan',
      setupRequiredBody:
        'Masukkan Project URL dan anon key Supabase anda untuk mengaktifkan penyelarasan bilik secara langsung.',
      setupRequiredBtn: 'Konfigurasi Supabase',
      manageSupabaseLink: 'Urus Sambungan Supabase',
      errNotConfigured:
        'Supabase belum dikonfigurasi. Sila tekan "Konfigurasi Supabase" untuk menyambungkan pangkalan data.',
      errRoomCode: 'Kod bilik hendaklah 4 hingga 16 huruf atau nombor tanpa ruang.',
      errPin: 'PIN hendaklah terdiri daripada 4 hingga 6 digit nombor.',
      errSecret: 'Kata laluan bilik hendaklah sekurang-kurangnya 4 aksara.',
      errGeneric: 'Permintaan tidak dapat diselesaikan. Sila semak maklumat anda.',
    },
    khatam: {
      dayOf: (cur: number, total: number) => `Hari ${cur} daripada ${total}`,
      daysUntilStart: (days: number) => `${days} hari sebelum bermula`,
      pagesUnit: 'Muka Surat',
      notStarted: 'Sedia untuk memulakan bacaan',
      juzukSurah: (juzuk: number, surah: string) => `Juzuk ${juzuk} · Surah ${surah}`,
      targetMultiplier: (n: number) => `Sasaran ${n}× khatam`,
      progressLabel: 'Kemajuan Mushaf',
      shareCardBtn: 'Kad',
      shareCardAria: 'Kongsi kad pencapaian',
      shareCardTitle: 'Kad Pencapaian',
      shareCardDownload: 'Muat Turun / Kongsi (PNG)',
      shareCardSharedToast: 'Kad pencapaian sedia dikongsi.',
      shareCardSavedToast: 'Kad pencapaian telah dimuat turun.',
      spotlightEyebrow: 'Sasaran Bacaan Hari Ini',
      spotlightUnit: 'Muka Surat Hari Ini',
      spotlightEstimate: (totalMin: number, perSolatPages: number, perSolatMin: number) =>
        `Anggaran ~${totalMin} minit · ~${perSolatPages} m/s (~${perSolatMin} minit) setiap solat`,
      spotlightDoneTitle: 'Alhamdulillah, Khatam!',
      spotlightDoneSub: 'Bacaan 604 muka surat selesai. Anda boleh menetapkan sasaran baharu di Tetapan.',
      spotlightCatchUp: (behind: number) =>
        `Tertunggak ${behind} muka surat daripada jadual. Tambah sedikit demi sedikit hari ini.`,
      spotlightAhead: 'Prestasi anda berada di hadapan jadual. Kekalkan momentum ini.',
      spotlightDaysMeta: (days: number, pagesLeft: number) =>
        `Baki ${days} hari · ${pagesLeft} muka surat lagi`,
      paceEven: 'Rentak Sekata',
      paceWeekend: 'Boost Hujung Minggu',
      paceWeekendSummary: (weekday: number, weekend: number, isWeekend: boolean) =>
        isWeekend
          ? `Hari hujung minggu · Sasaran Sabtu/Ahad: ${weekend} m/s (Isnin–Jumaat: ${weekday} m/s)`
          : `Isnin–Jumaat: ${weekday} m/s · Hujung minggu: ${weekend} m/s`,
      primaryBtnTitle: '+ 4 Muka Surat',
      primaryBtnSub: 'Satu Waktu Solat',
      plusOneBtn: '+ 1 Muka Surat',
      plusOneAria: 'Tambah 1 muka surat',
      choosePageBtn: 'Halaman / Surah',
      undoOneBtn: 'Undur 1 muka surat',
      undoOneAria: 'Undur 1 muka surat',
      quranComBtn: (page: number) => `Teruskan Baca di Quran.com (Halaman ${page})`,
      quranComSub: 'Buka mushaf digital terus pada muka surat semasa',
      istiqamahTitle: 'Peta Istiqamah',
      istiqamahStreak: (n: number) => `${n} hari berturut-turut`,
      istiqamahSummary: (done: number, total: number) => `${done} daripada ${total} hari direkodkan`,
      legendDone: 'Direkod',
      legendUdzur: 'Udzur',
      legendMissed: 'Terlepas',
      legendUpcoming: 'Akan Datang',
      solatTitle: 'Rekod 5 Waktu Solat',
      solatSubtitle: 'Setiap tanda mengemas kini 4 muka surat secara automatik.',
      solatLabels: {
        subuh: 'Subuh',
        zohor: 'Zohor',
        asar: 'Asar',
        maghrib: 'Maghrib',
        isyak: 'Isyak',
      },
      bookmarkTitle: 'Penanda Terakhir',
      bookmarkPlaceholder: 'Contoh: Al-Baqarah ayat 142',
      saveBtn: 'Simpan',
      udzurTitle: 'Tempoh Rehat (Udzur)',
      udzurSubtitle: 'Hari rehat dikecualikan daripada pengiraan jadual.',
      udzurDaysLabel: 'Bilangan hari rehat',
      decUdzurAria: 'Kurangkan hari rehat',
      incUdzurAria: 'Tambah hari rehat',
      pickerTitle: 'Pilih Muka Surat atau Surah',
      pickerPageLabel: 'Nombor Muka Surat (Mushaf Madinah 0–604)',
      pickerApplyBtn: 'Tetapkan',
      pickerPreview: (juzuk: number, surah: string) => `Juzuk ${juzuk} · Surah ${surah}`,
      pickerSurahLabel: 'Lompat ke Permulaan Surah',
      pickerGoBtn: 'Pergi',
      closeAria: 'Tutup dialog',
    },
    geng: {
      collectiveEyebrow: 'Pencapaian Kolektif Kumpulan',
      collectiveUnit: (count: string) => `${count}× Khatam Bersama`,
      collectiveProgressLabel: 'Kemajuan ke Khatam Seterusnya',
      summaryPages: 'Jumlah M/S',
      summaryMembers: 'Ahli Aktif',
      summaryOnTrack: 'Mengikut Jadual',
      shareWhatsapp: 'Kongsi ke WhatsApp',
      copyAria: 'Salin ringkasan ke papan klip',
      membersHeading: (count: number) => `Kemajuan Ahli (${count})`,
      sortHint: 'Susunan abjad',
      youBadge: 'Anda',
      adminBadge: 'Pentadbir',
      notStarted: 'Belum bermula',
      memberProgress: (juzuk: number, page: number, surah: string) =>
        `Juzuk ${juzuk} · Muka Surat ${page} (${surah})`,
      remindBtn: 'Hantar Peringatan',
      remindMsg: (name: string, page: number, total: number) =>
        `Assalamualaikum ${name}, marilah kita meneruskan bacaan hari ini (kemajuan semasa: muka surat ${page}/${total}). Semoga dipermudahkan dan dikurniakan keistiqamahan hingga khatam.`,
      copiedToast: 'Ringkasan telah disalin untuk ditampal ke WhatsApp.',
      copyFailedToast: 'Tidak dapat menyalin secara automatik. Sila gunakan butang WhatsApp.',
    },
    tadarus: {
      eyebrow: 'Tadarus 30 Juzuk Berkumpulan',
      roundHeading: (round: number) => `Pusingan ${round}`,
      roundProgress: (done: number, active: number) =>
        `${done} daripada 30 juzuk selesai · ${active} sedang dibaca`,
      newRoundBtn: 'Pusingan Baharu',
      allDoneBanner: (round: number) =>
        `Alhamdulillah, kesemua 30 juzuk bagi Pusingan ${round} telah selesai.`,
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
      statusTaken: 'Sedang Dibaca',
      modalPageRange: (range: string, start: number, end: number) =>
        `${range} · Muka Surat ${start}–${end}`,
      modalStatusLabel: 'Status semasa:',
      modalStatusAvailable: 'Belum dipilih oleh mana-mana ahli',
      modalStatusInProgress: (name: string) => `Sedang dibaca oleh ${name}`,
      modalStatusCompleted: (name: string) => `Telah diselesaikan oleh ${name}`,
      claimBtn: (n: number) => `Pilih Juzuk ${n}`,
      completeBtn: 'Tandakan Selesai',
      releaseBtn: 'Lepaskan Juzuk',
      reopenBtn: 'Buka Semula Sebagai Tersedia',
      ownerOnlyNote:
        'Hanya ahli yang memilih juzuk ini atau pentadbir bilik dibenarkan mengemas kini status.',
      confirmRoundTitle: (nextRound: number) => `Mulakan Pusingan ${nextRound}?`,
      confirmRoundBody: (nextRound: number) =>
        `Kesemua 30 juzuk baharu akan dibuka untuk Pusingan ${nextRound}. Rekod pusingan terdahulu kekal tersimpan.`,
      cancelBtn: 'Batal',
      confirmRoundBtn: 'Ya, Mulakan',
    },
    settings: {
      appearanceSection: 'Paparan & Bacaan',
      themeLabel: 'Mod Warna',
      themeLight: 'Cerah',
      themeDark: 'Gelap',
      langLabel: 'Bahasa',
      speedLabel: 'Anggaran Kelajuan Bacaan',
      speedSlow: 'Perlahan',
      speedMedium: 'Sederhana',
      speedFast: 'Laju',
      calendarSection: 'Peringatan Kalendar Telefon',
      calendarDesc:
        'Jana fail .ics untuk Apple Calendar atau Google Calendar supaya telefon mengingatkan anda setiap hari.',
      morningLabel: 'Sesi Pagi',
      nightLabel: 'Sesi Malam',
      downloadIcsBtn: 'Tambah Peringatan ke Kalendar (.ics)',
      icsDownloadedToast: 'Fail kalendar dimuat turun. Buka fail untuk menambah peringatan.',
      roomSection: 'Kumpulan Aktif',
      roomCode: (code: string, days: number) => `Kod Bilik: ${code} · ${days} hari`,
      copyCodeBtn: 'Salin Kod',
      copiedCodeToast: (code: string) => `Kod bilik ${code} telah disalin.`,
      targetLabel: 'Sasaran Khatam Peribadi',
      targetOption: (n: number) => `${n}× Khatam`,
      adminSection: 'Tetapan Pentadbir',
      lockRoomTitle: 'Kunci Pendaftaran Bilik',
      lockRoomDesc: 'Apabila dikunci, ahli baharu tidak boleh menyertai walaupun mempunyai kata laluan.',
      lockedBadge: 'Dikunci',
      rotateSecretLabel: 'Tukar Kata Laluan Bilik',
      rotateSecretPlaceholder: 'Kata laluan baharu (min. 4 aksara)',
      rotateSecretBtn: 'Kemaskini',
      roomNameLabel: 'Nama Kumpulan',
      startDateLabel: 'Tarikh Mula',
      daysLabel: 'Jumlah Hari',
      saveRoomBtn: 'Simpan Tetapan Bilik',
      manageMembersLabel: 'Senarai Ahli (maks. 30)',
      removeBtn: 'Keluarkan',
      securitySection: 'Keselamatan & Sesi',
      securityTitle: 'Perlindungan Pangkalan Data Aktif',
      securityDesc:
        'RLS DENY-ALL, RPC SECURITY DEFINER, bcrypt, had 30 ahli, kunci pendaftaran, serta token sesi SHA-256.',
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
        'Masukkan hanya Project URL dan anon/publishable key. Jangan gunakan service_role atau secret key di bahagian hadapan aplikasi.',
      envNotice:
        'Aplikasi telah dikonfigurasi melalui pemboleh ubah persekitaran. Nilai di bawah hanya untuk gantian sementara pada peranti ini.',
      urlLabel: 'Project URL Supabase',
      keyLabel: 'Anon / Publishable Key',
      removeBtn: 'Padam',
      saveBtn: 'Simpan Konfigurasi',
    },
    toasts: {
      supabaseUpdated: 'Konfigurasi Supabase telah dikemas kini.',
      roomUpdated: 'Tetapan bilik berjaya dikemas kini.',
      roomLocked: 'Pendaftaran bilik telah dikunci.',
      roomUnlocked: 'Pendaftaran bilik telah dibuka semula.',
      secretRotated: 'Kata laluan bilik berjaya ditukar.',
      secretTooShort: 'Kata laluan baharu mesti sekurang-kurangnya 4 aksara.',
      memberRemoved: 'Ahli telah dikeluarkan daripada bilik.',
      loggedOutAll: 'Semua sesi peranti telah ditamatkan.',
      juzukClaimed: (n: number) => `Juzuk ${n} telah dipilih.`,
      juzukCompleted: (n: number) => `Alhamdulillah, Juzuk ${n} telah ditandakan selesai.`,
      juzukReleased: (n: number) => `Juzuk ${n} telah dilepaskan semula.`,
      newRoundStarted: (r: number) => `Pusingan ${r} telah dimulakan.`,
      bookmarkSaved: 'Penanda terakhir telah disimpan.',
      errSaveProgress: 'Gagal menyimpan kemajuan bacaan.',
      errTadarus: 'Gagal mengemas kini status tadarus.',
      errNewRound: 'Gagal memulakan pusingan baharu.',
      errUpdateRoom: 'Gagal mengemas kini tetapan bilik.',
      errRemoveMember: 'Gagal mengeluarkan ahli.',
      errSecurityAction: 'Gagal mengemas kini tetapan keselamatan.',
      errSync: 'Gagal menyegerakkan data terkini.',
    },
  },
  en: {
    brandSubtitle: 'Quran Khatam & Tadarus Companion',
    loading: 'Loading GengKhatam...',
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
    auth: {
      tabEnter: 'Enter Room',
      tabCreate: 'Create Room',
      firstTimeToggle: 'First time joining this room',
      firstTimeHint: 'Enable this if you have not registered your name in this room yet.',
      roomNameLabel: 'Circle Name',
      roomNamePlaceholder: 'Example: Family Khatam Circle',
      roomCodeLabel: 'Room Code',
      roomCodePlaceholder: 'Example: KHATAM27',
      roomSecretLabel: 'Room Passcode',
      roomSecretPlaceholder: 'Minimum 4 characters',
      startDateLabel: 'Start Date',
      daysLabel: 'Total Days',
      displayNameLabel: 'Display Name',
      displayNamePlaceholder: 'Example: Hafiz',
      pinLabel: 'Personal PIN (4–6 digits)',
      submitCreate: 'Create Room & Begin',
      submitJoin: 'Register & Join Room',
      submitLogin: 'Sign In',
      submitting: 'Please wait...',
      securityNote: 'PINs and room passcodes are securely hashed (bcrypt).',
      setupRequiredTitle: 'Database Connection Required',
      setupRequiredBody:
        'Enter your Supabase Project URL and anon key to enable live room synchronisation.',
      setupRequiredBtn: 'Configure Supabase',
      manageSupabaseLink: 'Manage Supabase Connection',
      errNotConfigured:
        'Supabase is not configured yet. Select "Configure Supabase" to connect your database.',
      errRoomCode: 'Room code must contain 4 to 16 letters or numbers without spaces.',
      errPin: 'PIN must consist of 4 to 6 digits.',
      errSecret: 'Room passcode must be at least 4 characters long.',
      errGeneric: 'Unable to complete your request. Please verify your details.',
    },
    khatam: {
      dayOf: (cur: number, total: number) => `Day ${cur} of ${total}`,
      daysUntilStart: (days: number) => `${days} days until start`,
      pagesUnit: 'Pages',
      notStarted: 'Ready to begin your recitation',
      juzukSurah: (juzuk: number, surah: string) => `Juzuk ${juzuk} · Surah ${surah}`,
      targetMultiplier: (n: number) => `Target ${n}× khatam`,
      progressLabel: 'Mushaf Progress',
      shareCardBtn: 'Card',
      shareCardAria: 'Share milestone card',
      shareCardTitle: 'Milestone Card',
      shareCardDownload: 'Download / Share (PNG)',
      shareCardSharedToast: 'Milestone card ready to share.',
      shareCardSavedToast: 'Milestone card downloaded.',
      spotlightEyebrow: 'Today’s Recitation Goal',
      spotlightUnit: 'Pages Today',
      spotlightEstimate: (totalMin: number, perSolatPages: number, perSolatMin: number) =>
        `Est. ~${totalMin} min · ~${perSolatPages} pages (~${perSolatMin} min) per prayer`,
      spotlightDoneTitle: 'Alhamdulillah, Completed!',
      spotlightDoneSub: 'All 604 pages are complete. You may set a new goal in Settings.',
      spotlightCatchUp: (behind: number) =>
        `${behind} pages behind schedule. Catch up steadily at your own pace today.`,
      spotlightAhead: 'Your reading pace is comfortably ahead of schedule.',
      spotlightDaysMeta: (days: number, pagesLeft: number) =>
        `${days} days left · ${pagesLeft} pages remaining`,
      paceEven: 'Even Pace',
      paceWeekend: 'Weekend Boost',
      paceWeekendSummary: (weekday: number, weekend: number, isWeekend: boolean) =>
        isWeekend
          ? `Weekend schedule · Sat/Sun target: ${weekend} pages (Mon–Fri: ${weekday} pages)`
          : `Mon–Fri: ${weekday} pages · Sat/Sun: ${weekend} pages`,
      primaryBtnTitle: '+ 4 Pages',
      primaryBtnSub: 'One Prayer Session',
      plusOneBtn: '+ 1 Page',
      plusOneAria: 'Add 1 page',
      choosePageBtn: 'Page / Surah',
      undoOneBtn: 'Undo 1 page',
      undoOneAria: 'Undo 1 page',
      quranComBtn: (page: number) => `Continue on Quran.com (Page ${page})`,
      quranComSub: 'Open digital mushaf directly at your current page',
      istiqamahTitle: 'Consistency Map',
      istiqamahStreak: (n: number) => `${n}-day streak`,
      istiqamahSummary: (done: number, total: number) => `${done} of ${total} days recorded`,
      legendDone: 'Logged',
      legendUdzur: 'Rest',
      legendMissed: 'Missed',
      legendUpcoming: 'Upcoming',
      solatTitle: 'Five Daily Prayers',
      solatSubtitle: 'Each prayer logged automatically updates 4 pages.',
      solatLabels: {
        subuh: 'Fajr',
        zohor: 'Dhuhr',
        asar: 'Asr',
        maghrib: 'Maghrib',
        isyak: 'Isha',
      },
      bookmarkTitle: 'Last Bookmark',
      bookmarkPlaceholder: 'Example: Al-Baqarah verse 142',
      saveBtn: 'Save',
      udzurTitle: 'Rest Period (Udzur)',
      udzurSubtitle: 'Paused days are excluded from pacing calculations.',
      udzurDaysLabel: 'Number of rest days',
      decUdzurAria: 'Decrease rest days',
      incUdzurAria: 'Increase rest days',
      pickerTitle: 'Select Page or Surah',
      pickerPageLabel: 'Page Number (Madinah Mushaf 0–604)',
      pickerApplyBtn: 'Apply',
      pickerPreview: (juzuk: number, surah: string) => `Juzuk ${juzuk} · Surah ${surah}`,
      pickerSurahLabel: 'Jump to Start of Surah',
      pickerGoBtn: 'Go',
      closeAria: 'Close dialog',
    },
    geng: {
      collectiveEyebrow: 'Collective Circle Milestone',
      collectiveUnit: (count: string) => `${count}× Collective Khatam`,
      collectiveProgressLabel: 'Progress Toward Next Khatam',
      summaryPages: 'Total Pages',
      summaryMembers: 'Members',
      summaryOnTrack: 'On Schedule',
      shareWhatsapp: 'Share to WhatsApp',
      copyAria: 'Copy summary to clipboard',
      membersHeading: (count: number) => `Member Progress (${count})`,
      sortHint: 'Alphabetical',
      youBadge: 'You',
      adminBadge: 'Admin',
      notStarted: 'Not started',
      memberProgress: (juzuk: number, page: number, surah: string) =>
        `Juzuk ${juzuk} · Page ${page} (${surah})`,
      remindBtn: 'Send Reminder',
      remindMsg: (name: string, page: number, total: number) =>
        `Assalamualaikum ${name}, a gentle reminder to continue today's recitation (current progress: page ${page}/${total}). May it remain consistent until khatam.`,
      copiedToast: 'Summary copied and ready to paste into WhatsApp.',
      copyFailedToast: 'Unable to copy automatically. Please use the WhatsApp button.',
    },
    tadarus: {
      eyebrow: 'Group 30-Juzuk Tadarus',
      roundHeading: (round: number) => `Round ${round}`,
      roundProgress: (done: number, active: number) =>
        `${done} of 30 juzuk completed · ${active} in progress`,
      newRoundBtn: 'New Round',
      allDoneBanner: (round: number) =>
        `Alhamdulillah, all 30 juzuk for Round ${round} have been completed.`,
      filters: {
        all: 'All',
        available: 'Open',
        in_progress: 'Active',
        completed: 'Done',
      },
      emptyFilter: 'No juzuk currently in this category.',
      juzukTitle: (n: number) => `Juzuk ${n}`,
      statusAvailable: 'Open',
      statusMine: 'Yours',
      statusTaken: 'In Progress',
      modalPageRange: (range: string, start: number, end: number) =>
        `${range} · Pages ${start}–${end}`,
      modalStatusLabel: 'Current status:',
      modalStatusAvailable: 'Available for any member to claim',
      modalStatusInProgress: (name: string) => `Currently being read by ${name}`,
      modalStatusCompleted: (name: string) => `Completed by ${name}`,
      claimBtn: (n: number) => `Claim Juzuk ${n}`,
      completeBtn: 'Mark as Completed',
      releaseBtn: 'Release Juzuk',
      reopenBtn: 'Reopen as Available',
      ownerOnlyNote:
        'Only the assigned member or a room administrator may update this juzuk.',
      confirmRoundTitle: (nextRound: number) => `Begin Round ${nextRound}?`,
      confirmRoundBody: (nextRound: number) =>
        `A fresh set of 30 juzuk will open for Round ${nextRound}. Previous round records remain preserved.`,
      cancelBtn: 'Cancel',
      confirmRoundBtn: 'Yes, Begin',
    },
    settings: {
      appearanceSection: 'Appearance & Reading',
      themeLabel: 'Theme',
      themeLight: 'Light',
      themeDark: 'Dark',
      langLabel: 'Language',
      speedLabel: 'Estimated Reading Pace',
      speedSlow: 'Calm',
      speedMedium: 'Steady',
      speedFast: 'Brisk',
      calendarSection: 'Phone Calendar Reminders',
      calendarDesc:
        'Export an .ics file for Apple Calendar or Google Calendar for reliable daily reminders.',
      morningLabel: 'Morning Session',
      nightLabel: 'Evening Session',
      downloadIcsBtn: 'Add Reminders to Calendar (.ics)',
      icsDownloadedToast: 'Calendar file downloaded. Open it to import your reminders.',
      roomSection: 'Active Circle',
      roomCode: (code: string, days: number) => `Room Code: ${code} · ${days} days`,
      copyCodeBtn: 'Copy Code',
      copiedCodeToast: (code: string) => `Room code ${code} copied.`,
      targetLabel: 'Personal Khatam Goal',
      targetOption: (n: number) => `${n}× Khatam`,
      adminSection: 'Administrator Settings',
      lockRoomTitle: 'Lock New Registrations',
      lockRoomDesc: 'When locked, new members cannot join even with the room passcode.',
      lockedBadge: 'Locked',
      rotateSecretLabel: 'Rotate Room Passcode',
      rotateSecretPlaceholder: 'New passcode (min. 4 characters)',
      rotateSecretBtn: 'Update',
      roomNameLabel: 'Circle Name',
      startDateLabel: 'Start Date',
      daysLabel: 'Total Days',
      saveRoomBtn: 'Save Room Settings',
      manageMembersLabel: 'Members (max. 30)',
      removeBtn: 'Remove',
      securitySection: 'Security & Sessions',
      securityTitle: 'Database Protection Active',
      securityDesc:
        'RLS DENY-ALL, SECURITY DEFINER RPCs, bcrypt hashing, 30-member cap, registration lock, and SHA-256 session tokens.',
      manageSupabaseBtn: 'Manage Supabase Connection',
      logoutAllBtn: 'Sign Out All Devices',
      logoutBtn: (name: string) => `Sign Out (${name})`,
      confirmRemoveTitle: (name: string) => `Remove ${name}?`,
      confirmRemoveBody:
        'This member session will be revoked and any unfinished juzuk assignments will be released.',
      confirmRemoveBtn: 'Yes, Remove',
      confirmLogoutAllTitle: 'Sign out all devices?',
      confirmLogoutAllBody:
        'All active sessions for your account across every phone and browser will be revoked immediately.',
      confirmLogoutAllBtn: 'Yes, Revoke All',
    },
    supabaseModal: {
      title: 'Supabase Configuration',
      warningLead: 'Security Notice:',
      warningBody:
        'Provide only the Project URL and anon/publishable key. Never place a service_role or secret key on the client side.',
      envNotice:
        'This app is already configured via environment variables. Values below only override settings on this device.',
      urlLabel: 'Supabase Project URL',
      keyLabel: 'Anon / Publishable Key',
      removeBtn: 'Clear',
      saveBtn: 'Save Configuration',
    },
    toasts: {
      supabaseUpdated: 'Supabase configuration updated.',
      roomUpdated: 'Room settings updated.',
      roomLocked: 'Room registrations have been locked.',
      roomUnlocked: 'Room registrations are now open.',
      secretRotated: 'Room passcode updated successfully.',
      secretTooShort: 'New passcode must be at least 4 characters.',
      memberRemoved: 'Member removed from the room.',
      loggedOutAll: 'All device sessions have been revoked.',
      juzukClaimed: (n: number) => `Juzuk ${n} has been assigned to you.`,
      juzukCompleted: (n: number) => `Alhamdulillah, Juzuk ${n} marked as completed.`,
      juzukReleased: (n: number) => `Juzuk ${n} has been released.`,
      newRoundStarted: (r: number) => `Round ${r} has begun.`,
      bookmarkSaved: 'Last bookmark saved.',
      errSaveProgress: 'Unable to save reading progress.',
      errTadarus: 'Unable to update tadarus status.',
      errNewRound: 'Unable to start a new round.',
      errUpdateRoom: 'Unable to update room settings.',
      errRemoveMember: 'Unable to remove member.',
      errSecurityAction: 'Unable to update security setting.',
      errSync: 'Unable to synchronise latest data.',
    },
  },
} as const;
