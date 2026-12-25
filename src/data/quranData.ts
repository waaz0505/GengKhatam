import type { Lang } from '../i18n/translations';
import type {
  MemberInfo,
  PaceStrategy,
  PacingStatus,
  ReadingSpeed,
  RoomInfo,
  SolatChecklistMap,
  SolatKey,
  TadarusJuzuk,
} from '../types';

export const TOTAL_MUSHAF_PAGES = 604;

export interface JuzukInfo {
  number: number;
  startPage: number;
  endPage: number;
  surahRange: string;
}

export interface SurahInfo {
  number: number;
  name: string;
  startPage: number;
}

export const JUZUK_LIST: JuzukInfo[] = [
  { number: 1, startPage: 1, endPage: 21, surahRange: 'Al-Fatihah – Al-Baqarah' },
  { number: 2, startPage: 22, endPage: 41, surahRange: 'Al-Baqarah' },
  { number: 3, startPage: 42, endPage: 62, surahRange: 'Al-Baqarah – Ali Imran' },
  { number: 4, startPage: 62, endPage: 81, surahRange: 'Ali Imran – An-Nisa' },
  { number: 5, startPage: 82, endPage: 101, surahRange: 'An-Nisa' },
  { number: 6, startPage: 102, endPage: 121, surahRange: 'An-Nisa – Al-Maidah' },
  { number: 7, startPage: 121, endPage: 141, surahRange: "Al-Maidah – Al-An'am" },
  { number: 8, startPage: 142, endPage: 161, surahRange: "Al-An'am – Al-A'raf" },
  { number: 9, startPage: 162, endPage: 181, surahRange: "Al-A'raf – Al-Anfal" },
  { number: 10, startPage: 182, endPage: 201, surahRange: 'Al-Anfal – At-Taubah' },
  { number: 11, startPage: 201, endPage: 221, surahRange: 'At-Taubah – Hud' },
  { number: 12, startPage: 222, endPage: 241, surahRange: 'Hud – Yusuf' },
  { number: 13, startPage: 242, endPage: 261, surahRange: 'Yusuf – Ibrahim' },
  { number: 14, startPage: 262, endPage: 281, surahRange: 'Al-Hijr – An-Nahl' },
  { number: 15, startPage: 282, endPage: 301, surahRange: 'Al-Isra – Al-Kahfi' },
  { number: 16, startPage: 302, endPage: 321, surahRange: 'Al-Kahfi – Taha' },
  { number: 17, startPage: 322, endPage: 341, surahRange: 'Al-Anbiya – Al-Hajj' },
  { number: 18, startPage: 342, endPage: 361, surahRange: "Al-Mu'minun – Al-Furqan" },
  { number: 19, startPage: 362, endPage: 381, surahRange: "Al-Furqan – An-Naml" },
  { number: 20, startPage: 382, endPage: 401, surahRange: 'An-Naml – Al-Ankabut' },
  { number: 21, startPage: 402, endPage: 421, surahRange: 'Al-Ankabut – Al-Ahzab' },
  { number: 22, startPage: 422, endPage: 441, surahRange: 'Al-Ahzab – Yasin' },
  { number: 23, startPage: 442, endPage: 461, surahRange: 'Yasin – Az-Zumar' },
  { number: 24, startPage: 462, endPage: 481, surahRange: 'Az-Zumar – Fussilat' },
  { number: 25, startPage: 482, endPage: 502, surahRange: 'Fussilat – Al-Jathiyah' },
  { number: 26, startPage: 502, endPage: 521, surahRange: 'Al-Ahqaf – Adz-Dzariyat' },
  { number: 27, startPage: 522, endPage: 541, surahRange: 'Adz-Dzariyat – Al-Hadid' },
  { number: 28, startPage: 542, endPage: 561, surahRange: 'Al-Mujadilah – At-Tahrim' },
  { number: 29, startPage: 562, endPage: 581, surahRange: 'Al-Mulk – Al-Mursalat' },
  { number: 30, startPage: 582, endPage: 604, surahRange: "An-Naba' – An-Nas" },
];

// Standard Mushaf Madinah (604 pages) Surah start pages
export const SURAH_LIST: SurahInfo[] = [
  { number: 1, name: 'Al-Fatihah', startPage: 1 },
  { number: 2, name: 'Al-Baqarah', startPage: 2 },
  { number: 3, name: 'Ali Imran', startPage: 50 },
  { number: 4, name: 'An-Nisa', startPage: 77 },
  { number: 5, name: 'Al-Maidah', startPage: 106 },
  { number: 6, name: "Al-An'am", startPage: 128 },
  { number: 7, name: "Al-A'raf", startPage: 151 },
  { number: 8, name: 'Al-Anfal', startPage: 177 },
  { number: 9, name: 'At-Taubah', startPage: 187 },
  { number: 10, name: 'Yunus', startPage: 208 },
  { number: 11, name: 'Hud', startPage: 221 },
  { number: 12, name: 'Yusuf', startPage: 235 },
  { number: 13, name: "Ar-Ra'd", startPage: 249 },
  { number: 14, name: 'Ibrahim', startPage: 255 },
  { number: 15, name: 'Al-Hijr', startPage: 262 },
  { number: 16, name: 'An-Nahl', startPage: 267 },
  { number: 17, name: 'Al-Isra', startPage: 282 },
  { number: 18, name: 'Al-Kahfi', startPage: 293 },
  { number: 19, name: 'Maryam', startPage: 305 },
  { number: 20, name: 'Taha', startPage: 312 },
  { number: 21, name: 'Al-Anbiya', startPage: 322 },
  { number: 22, name: 'Al-Hajj', startPage: 332 },
  { number: 23, name: "Al-Mu'minun", startPage: 342 },
  { number: 24, name: 'An-Nur', startPage: 350 },
  { number: 25, name: 'Al-Furqan', startPage: 359 },
  { number: 26, name: "Asy-Syu'ara", startPage: 367 },
  { number: 27, name: 'An-Naml', startPage: 377 },
  { number: 28, name: 'Al-Qasas', startPage: 385 },
  { number: 29, name: 'Al-Ankabut', startPage: 396 },
  { number: 30, name: 'Ar-Rum', startPage: 404 },
  { number: 31, name: 'Luqman', startPage: 411 },
  { number: 32, name: 'As-Sajdah', startPage: 415 },
  { number: 33, name: 'Al-Ahzab', startPage: 418 },
  { number: 34, name: 'Saba', startPage: 428 },
  { number: 35, name: 'Fatir', startPage: 434 },
  { number: 36, name: 'Yasin', startPage: 440 },
  { number: 37, name: 'As-Saffat', startPage: 446 },
  { number: 38, name: 'Sad', startPage: 453 },
  { number: 39, name: 'Az-Zumar', startPage: 458 },
  { number: 40, name: 'Ghafir', startPage: 467 },
  { number: 41, name: 'Fussilat', startPage: 477 },
  { number: 42, name: 'Asy-Syura', startPage: 483 },
  { number: 43, name: 'Az-Zukhruf', startPage: 489 },
  { number: 44, name: 'Ad-Dukhan', startPage: 496 },
  { number: 45, name: 'Al-Jathiyah', startPage: 499 },
  { number: 46, name: 'Al-Ahqaf', startPage: 502 },
  { number: 47, name: 'Muhammad', startPage: 507 },
  { number: 48, name: 'Al-Fath', startPage: 511 },
  { number: 49, name: 'Al-Hujurat', startPage: 515 },
  { number: 50, name: 'Qaf', startPage: 518 },
  { number: 51, name: 'Adz-Dzariyat', startPage: 520 },
  { number: 52, name: 'At-Tur', startPage: 523 },
  { number: 53, name: 'An-Najm', startPage: 526 },
  { number: 54, name: 'Al-Qamar', startPage: 528 },
  { number: 55, name: 'Ar-Rahman', startPage: 531 },
  { number: 56, name: "Al-Waqi'ah", startPage: 534 },
  { number: 57, name: 'Al-Hadid', startPage: 537 },
  { number: 58, name: 'Al-Mujadilah', startPage: 542 },
  { number: 59, name: 'Al-Hasyr', startPage: 545 },
  { number: 60, name: 'Al-Mumtahanah', startPage: 549 },
  { number: 61, name: 'As-Saff', startPage: 551 },
  { number: 62, name: "Al-Jumu'ah", startPage: 553 },
  { number: 63, name: 'Al-Munafiqun', startPage: 554 },
  { number: 64, name: 'At-Taghabun', startPage: 556 },
  { number: 65, name: 'At-Talaq', startPage: 558 },
  { number: 66, name: 'At-Tahrim', startPage: 560 },
  { number: 67, name: 'Al-Mulk', startPage: 562 },
  { number: 68, name: 'Al-Qalam', startPage: 564 },
  { number: 69, name: 'Al-Haqqah', startPage: 566 },
  { number: 70, name: "Al-Ma'arij", startPage: 568 },
  { number: 71, name: 'Nuh', startPage: 570 },
  { number: 72, name: 'Al-Jinn', startPage: 572 },
  { number: 73, name: 'Al-Muzzammil', startPage: 574 },
  { number: 74, name: 'Al-Muddaththir', startPage: 575 },
  { number: 75, name: 'Al-Qiyamah', startPage: 577 },
  { number: 76, name: 'Al-Insan', startPage: 578 },
  { number: 77, name: 'Al-Mursalat', startPage: 580 },
  { number: 78, name: "An-Naba'", startPage: 582 },
  { number: 79, name: "An-Nazi'at", startPage: 583 },
  { number: 80, name: 'Abasa', startPage: 585 },
  { number: 81, name: 'At-Takwir', startPage: 586 },
  { number: 82, name: 'Al-Infitar', startPage: 587 },
  { number: 83, name: 'Al-Mutaffifin', startPage: 587 },
  { number: 84, name: 'Al-Insyiqaq', startPage: 589 },
  { number: 85, name: 'Al-Buruj', startPage: 590 },
  { number: 86, name: 'At-Tariq', startPage: 591 },
  { number: 87, name: "Al-A'la", startPage: 591 },
  { number: 88, name: 'Al-Ghasyiyah', startPage: 592 },
  { number: 89, name: 'Al-Fajr', startPage: 593 },
  { number: 90, name: 'Al-Balad', startPage: 594 },
  { number: 91, name: 'Asy-Syams', startPage: 595 },
  { number: 92, name: 'Al-Lail', startPage: 595 },
  { number: 93, name: 'Ad-Duha', startPage: 596 },
  { number: 94, name: 'Asy-Syarh', startPage: 596 },
  { number: 95, name: 'At-Tin', startPage: 597 },
  { number: 96, name: "Al-'Alaq", startPage: 597 },
  { number: 97, name: 'Al-Qadr', startPage: 598 },
  { number: 98, name: 'Al-Bayyinah', startPage: 598 },
  { number: 99, name: 'Az-Zalzalah', startPage: 599 },
  { number: 100, name: "Al-'Adiyat", startPage: 599 },
  { number: 101, name: "Al-Qari'ah", startPage: 600 },
  { number: 102, name: 'At-Takathur', startPage: 600 },
  { number: 103, name: "Al-'Asr", startPage: 601 },
  { number: 104, name: 'Al-Humazah', startPage: 601 },
  { number: 105, name: 'Al-Fil', startPage: 601 },
  { number: 106, name: 'Quraisy', startPage: 602 },
  { number: 107, name: "Al-Ma'un", startPage: 602 },
  { number: 108, name: 'Al-Kauthar', startPage: 602 },
  { number: 109, name: 'Al-Kafirun', startPage: 603 },
  { number: 110, name: 'An-Nasr', startPage: 603 },
  { number: 111, name: 'Al-Masad', startPage: 603 },
  { number: 112, name: 'Al-Ikhlas', startPage: 604 },
  { number: 113, name: 'Al-Falaq', startPage: 604 },
  { number: 114, name: 'An-Nas', startPage: 604 },
];

export function clampPage(page: number): number {
  if (!Number.isFinite(page)) return 0;
  return Math.max(0, Math.min(TOTAL_MUSHAF_PAGES, Math.round(page)));
}

export function getJuzukFromPage(page: number): number {
  const p = clampPage(page);
  if (p <= 0) return 0;
  for (let i = JUZUK_LIST.length - 1; i >= 0; i--) {
    if (p >= JUZUK_LIST[i].startPage) {
      return JUZUK_LIST[i].number;
    }
  }
  return 1;
}

export function getSurahFromPage(page: number): SurahInfo {
  const p = Math.max(1, clampPage(page));
  for (let i = SURAH_LIST.length - 1; i >= 0; i--) {
    if (p >= SURAH_LIST[i].startPage) {
      return SURAH_LIST[i];
    }
  }
  return SURAH_LIST[0];
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export interface PacingInput {
  currentPage: number;
  targetKhatam: number;
  startDate: string; // YYYY-MM-DD
  ramadhanDays: number;
  isUdzur: boolean;
  udzurDays: number;
  udzurStartDate?: string | null;
  udzurEndDate?: string | null;
  today?: Date;
  lang?: Lang;
}

export const MAX_UDZUR_DAYS = 15;

export function countInclusiveDays(startKey: string, endKey: string): number {
  const s = parseDateLocal(startKey);
  const e = parseDateLocal(endKey);
  const diff = Math.round((e.getTime() - s.getTime()) / 86_400_000);
  return diff < 0 ? 0 : diff + 1;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const d = parseDateLocal(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return getTodayDateKey(d);
}

export function isDateInUdzurRange(
  dateKey: string,
  udzurStartDate?: string | null,
  udzurEndDate?: string | null
): boolean {
  if (!udzurStartDate || !udzurEndDate) return false;
  return dateKey >= udzurStartDate && dateKey <= udzurEndDate;
}

export function isMemberUdzurToday(
  member: {
    is_udzur: boolean;
    udzur_start_date?: string | null;
    udzur_end_date?: string | null;
  },
  today: Date = new Date()
): boolean {
  if (member.udzur_start_date && member.udzur_end_date) {
    return isDateInUdzurRange(
      getTodayDateKey(today),
      member.udzur_start_date,
      member.udzur_end_date
    );
  }
  return Boolean(member.is_udzur);
}

export function getEffectiveUdzurDays(
  member: {
    udzur_days: number;
    udzur_start_date?: string | null;
    udzur_end_date?: string | null;
  },
  roomStartDate: string,
  ramadhanDays: number
): number {
  if (member.udzur_start_date && member.udzur_end_date) {
    const roomEndDate = addDaysToDateKey(roomStartDate, Math.max(1, ramadhanDays) - 1);
    const overlapStart =
      member.udzur_start_date > roomStartDate ? member.udzur_start_date : roomStartDate;
    const overlapEnd =
      member.udzur_end_date < roomEndDate ? member.udzur_end_date : roomEndDate;
    if (overlapEnd < overlapStart) return 0;
    return Math.min(MAX_UDZUR_DAYS, countInclusiveDays(overlapStart, overlapEnd));
  }
  return Math.max(0, Math.min(MAX_UDZUR_DAYS, member.udzur_days || 0));
}

export function computeEndUdzurEarly(
  udzurStartDate: string,
  udzurEndDate: string,
  today: Date = new Date()
): {
  isUdzur: false;
  udzurDays: number;
  udzurStartDate: string | null;
  udzurEndDate: string | null;
} {
  const todayKey = getTodayDateKey(today);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);

  if (udzurStartDate >= todayKey) {
    return {
      isUdzur: false,
      udzurDays: 0,
      udzurStartDate: null,
      udzurEndDate: null,
    };
  }

  const trimmedEnd = udzurEndDate < yesterdayKey ? udzurEndDate : yesterdayKey;
  const days = Math.min(MAX_UDZUR_DAYS, countInclusiveDays(udzurStartDate, trimmedEnd));
  return {
    isUdzur: false,
    udzurDays: days,
    udzurStartDate,
    udzurEndDate: trimmedEnd,
  };
}

export function computeExtendUdzurByOneDay(
  udzurStartDate: string | null | undefined,
  udzurEndDate: string | null | undefined,
  today: Date = new Date()
): {
  isUdzur: boolean;
  udzurDays: number;
  udzurStartDate: string;
  udzurEndDate: string;
} | null {
  const todayKey = getTodayDateKey(today);
  const start = udzurStartDate && udzurEndDate ? udzurStartDate : todayKey;
  const baseEnd = udzurStartDate && udzurEndDate ? udzurEndDate : todayKey;
  const nextEnd = addDaysToDateKey(baseEnd, 1);
  const days = countInclusiveDays(start, nextEnd);
  if (days > MAX_UDZUR_DAYS) return null;
  return {
    isUdzur: isDateInUdzurRange(todayKey, start, nextEnd),
    udzurDays: days,
    udzurStartDate: start,
    udzurEndDate: nextEnd,
  };
}

export function formatShortDateLabel(dateKey: string, lang: Lang = 'ms'): string {
  const d = parseDateLocal(dateKey);
  return d.toLocaleDateString(lang === 'en' ? 'en-MY' : 'ms-MY', {
    day: 'numeric',
    month: 'short',
  });
}

export interface PacingResult {
  isPreRamadhan: boolean;
  daysUntilStart: number;
  currentDay: number; // 1..ramadhanDays (0 if pre-Ramadhan)
  activeTotalDays: number;
  activeDaysElapsed: number;
  activeDaysRemaining: number;
  totalTargetPages: number;
  pagesRemaining: number;
  expectedPageToday: number;
  deltaPages: number; // currentPage - expectedPageToday (scaled to 604)
  dailyTargetBase: number;
  dailyTargetNew: number;
  perSolatTarget: number;
  percentComplete: number; // 0..100
  status: PacingStatus;
  statusLabel: string;
}

export function calculatePacing(input: PacingInput): PacingResult {
  const today = input.today ?? new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayKey = getTodayDateKey(todayStart);
  const start = parseDateLocal(input.startDate);
  const ramadhanDays = Math.max(1, input.ramadhanDays);
  const targetKhatam = Math.max(1, input.targetKhatam);
  const hasDateRange = Boolean(input.udzurStartDate && input.udzurEndDate);
  const effectiveUdzurToday = isMemberUdzurToday(
    {
      is_udzur: input.isUdzur,
      udzur_start_date: input.udzurStartDate,
      udzur_end_date: input.udzurEndDate,
    },
    todayStart
  );
  const rawUdzurDays = getEffectiveUdzurDays(
    {
      udzur_days: input.udzurDays,
      udzur_start_date: input.udzurStartDate,
      udzur_end_date: input.udzurEndDate,
    },
    input.startDate,
    ramadhanDays
  );
  const udzurDays = Math.max(0, Math.min(ramadhanDays - 1, rawUdzurDays));
  const currentPage = clampPage(input.currentPage);

  // One full khatam display stays anchored to 604 pages for page tracker; target scales daily pace
  const totalTargetPages = TOTAL_MUSHAF_PAGES * targetKhatam;
  const effectiveReadPages = currentPage;
  const pagesRemaining = Math.max(0, totalTargetPages - effectiveReadPages);
  const percentComplete = Math.min(100, Math.round((currentPage / TOTAL_MUSHAF_PAGES) * 100));

  const diffDays = Math.round((todayStart.getTime() - start.getTime()) / 86_400_000);
  const isPreRamadhan = diffDays < 0;
  const daysUntilStart = isPreRamadhan ? Math.abs(diffDays) : 0;
  const currentDay = isPreRamadhan ? 0 : Math.min(ramadhanDays, diffDays + 1);

  const activeTotalDays = Math.max(1, ramadhanDays - udzurDays);
  let activeDaysElapsed = 0;
  let effectiveRemainingForMath = activeTotalDays;

  if (hasDateRange) {
    const endDateKey = addDaysToDateKey(input.startDate, ramadhanDays - 1);
    let elapsedActive = 0;
    let remainingActive = 0;
    for (let i = 0; i < ramadhanDays; i++) {
      const k = addDaysToDateKey(input.startDate, i);
      if (isDateInUdzurRange(k, input.udzurStartDate, input.udzurEndDate)) continue;
      if (!isPreRamadhan && k <= todayKey) elapsedActive++;
      if (isPreRamadhan || k >= todayKey) remainingActive++;
    }
    if (todayKey > endDateKey) {
      remainingActive = 1;
    }
    activeDaysElapsed = isPreRamadhan ? 0 : Math.min(activeTotalDays, elapsedActive);
    effectiveRemainingForMath = Math.max(1, remainingActive);
  } else {
    activeDaysElapsed = isPreRamadhan
      ? 0
      : Math.max(1, Math.min(activeTotalDays, currentDay - Math.min(udzurDays, currentDay - 1)));
    const calendarDaysRemaining = isPreRamadhan
      ? ramadhanDays
      : Math.max(1, ramadhanDays - currentDay + 1);
    effectiveRemainingForMath = isPreRamadhan
      ? activeTotalDays
      : Math.max(1, Math.min(activeTotalDays, calendarDaysRemaining));
  }
  const activeDaysRemaining = effectiveRemainingForMath;

  const dailyTargetBase = Math.ceil(totalTargetPages / activeTotalDays);
  const expectedPageToday = isPreRamadhan
    ? 0
    : Math.min(totalTargetPages, Math.round((totalTargetPages / activeTotalDays) * activeDaysElapsed));
  const deltaPages = isPreRamadhan ? effectiveReadPages : effectiveReadPages - expectedPageToday;

  const dailyTargetNew = pagesRemaining === 0 ? 0 : Math.ceil(pagesRemaining / effectiveRemainingForMath);
  const perSolatTarget = dailyTargetNew === 0 ? 0 : Math.ceil(dailyTargetNew / 5);

  const lang: Lang = input.lang ?? 'ms';
  let status: PacingStatus;
  let statusLabel: string;

  if (currentPage >= TOTAL_MUSHAF_PAGES) {
    status = 'completed';
    statusLabel = lang === 'en' ? 'Completed' : 'Khatam';
  } else if (effectiveUdzurToday) {
    status = 'udzur';
    statusLabel = lang === 'en' ? 'Rest Period' : 'Tempoh Rehat';
  } else if (isPreRamadhan) {
    status = effectiveReadPages > 0 ? 'ahead' : 'on_track';
    statusLabel =
      effectiveReadPages > 0
        ? lang === 'en'
          ? 'Early Start'
          : 'Mula Awal'
        : lang === 'en'
          ? 'Ready'
          : 'Sedia';
  } else if (deltaPages >= 10) {
    status = 'ahead';
    statusLabel = lang === 'en' ? 'Ahead' : 'Mendahului';
  } else if (deltaPages >= -4) {
    status = 'on_track';
    statusLabel = lang === 'en' ? 'On Schedule' : 'Mengikut Jadual';
  } else if (deltaPages >= -20) {
    status = 'catch_up';
    statusLabel = lang === 'en' ? 'Needs Attention' : 'Perlu Tambahan';
  } else {
    status = 'behind';
    statusLabel = lang === 'en' ? 'Behind Schedule' : 'Perlu Tambahan';
  }

  return {
    isPreRamadhan,
    daysUntilStart,
    currentDay,
    activeTotalDays,
    activeDaysElapsed,
    activeDaysRemaining,
    totalTargetPages,
    pagesRemaining,
    expectedPageToday,
    deltaPages,
    dailyTargetBase,
    dailyTargetNew,
    perSolatTarget,
    percentComplete,
    status,
    statusLabel,
  };
}

export function formatRelativeTime(
  isoDate: string,
  lang: Lang = 'ms',
  now: Date = new Date()
): string {
  const then = new Date(isoDate).getTime();
  if (!Number.isFinite(then)) return lang === 'en' ? 'Unknown' : 'Tidak diketahui';
  const diffSec = Math.max(0, Math.floor((now.getTime() - then) / 1000));
  if (diffSec < 60) return lang === 'en' ? 'Just now' : 'Baru sebentar';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === 'en' ? `${diffMin}m ago` : `${diffMin} minit lepas`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return lang === 'en' ? `${diffHours}h ago` : `${diffHours} jam lepas`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return lang === 'en' ? 'Yesterday' : 'Semalam';
  return lang === 'en' ? `${diffDays}d ago` : `${diffDays} hari lepas`;
}

export function formatRelativeTimeMs(isoDate: string, now: Date = new Date()): string {
  return formatRelativeTime(isoDate, 'ms', now);
}

export function isInactiveOver24h(isoDate: string, now: Date = new Date()): boolean {
  const then = new Date(isoDate).getTime();
  if (!Number.isFinite(then)) return false;
  return now.getTime() - then > 24 * 60 * 60 * 1000;
}

export function generateWhatsAppSummary(
  room: RoomInfo,
  members: MemberInfo[],
  tadarus: TadarusJuzuk[],
  today: Date = new Date(),
  lang: Lang = 'ms'
): string {
  const dateLabel = today.toLocaleDateString(lang === 'en' ? 'en-MY' : 'ms-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const sorted = [...members].sort((a, b) => a.display_name.localeCompare(b.display_name));
  const completedTadarus = tadarus.filter((t) => t.status === 'completed').length;
  const inProgressTadarus = tadarus.filter((t) => t.status === 'in_progress').length;

  const lines: string[] = [
    `*${room.room_name}* — ${lang === 'en' ? 'Summary' : 'Ringkasan'} ${dateLabel}`,
    `${lang === 'en' ? 'Room Code' : 'Kod Bilik'}: ${room.room_code}`,
    '',
    lang === 'en' ? '*Individual Khatam Progress:*' : '*Kemajuan Khatam Individu:*',
  ];

  for (const m of sorted) {
    const pacing = calculatePacing({
      currentPage: m.current_page,
      targetKhatam: m.target_khatam,
      startDate: room.start_date,
      ramadhanDays: room.ramadhan_days,
      isUdzur: isMemberUdzurToday(m, today),
      udzurDays: m.udzur_days,
      udzurStartDate: m.udzur_start_date,
      udzurEndDate: m.udzur_end_date,
      today,
      lang,
    });
    if (m.current_page === 0) {
      const notStartedText = lang === 'en' ? 'Not started' : 'Belum bermula';
      lines.push(
        `• ${m.display_name}: ${notStartedText} (0/${TOTAL_MUSHAF_PAGES}, 0%) — ${pacing.statusLabel}`
      );
    } else {
      const juzuk = getJuzukFromPage(m.current_page);
      const pageWord = lang === 'en' ? 'page' : 'muka surat';
      lines.push(
        `• ${m.display_name}: Juzuk ${juzuk} (${pageWord} ${m.current_page}/${TOTAL_MUSHAF_PAGES}, ${pacing.percentComplete}%) — ${pacing.statusLabel}`
      );
    }
  }

  lines.push('');
  lines.push(
    lang === 'en'
      ? `*Group Tadarus (Round ${room.tadarus_round}):*`
      : `*Tadarus Berkumpulan (Pusingan ${room.tadarus_round}):*`
  );
  lines.push(
    lang === 'en'
      ? `Completed: ${completedTadarus}/30 juzuk · In progress: ${inProgressTadarus} juzuk`
      : `Selesai: ${completedTadarus}/30 juzuk · Sedang dibaca: ${inProgressTadarus} juzuk`
  );

  const unclaimed = tadarus.filter((t) => t.status === 'available').map((t) => t.juzuk_number);
  if (unclaimed.length > 0 && unclaimed.length <= 10) {
    lines.push(
      lang === 'en' ? `Open juzuk: ${unclaimed.join(', ')}` : `Juzuk tersedia: ${unclaimed.join(', ')}`
    );
  } else if (unclaimed.length === 0 && completedTadarus < 30) {
    lines.push(
      lang === 'en' ? 'All juzuk have been assigned.' : 'Kesemua juzuk telah diagihkan.'
    );
  }

  lines.push('');
  lines.push(
    lang === 'en'
      ? 'May our recitation remain consistent until khatam.'
      : 'Semoga bacaan kita kekal istiqamah hingga khatam.'
  );
  return lines.join('\n');
}

// -----------------------------------------------------------------------------
// New Production Features: Quran.com Link, Weekend Planner, Reading Time,
// 30-Day Istiqamah Grid & Streak, Collective Khatam, .ics Calendar Reminders
// -----------------------------------------------------------------------------

export function getQuranComPageUrl(page: number): string {
  const safePage = Math.max(1, clampPage(page));
  return `https://quran.com/page/${safePage}`;
}

export function estimateReadingMinutes(pages: number, speed: ReadingSpeed = 'medium'): number {
  const safePages = Math.max(0, pages);
  if (safePages === 0) return 0;
  const minPerPage = speed === 'slow' ? 2.0 : speed === 'fast' ? 0.9 : 1.3;
  return Math.max(1, Math.round(safePages * minPerPage));
}

export interface WeekendPlanResult {
  weekdayTarget: number;
  weekendTarget: number;
  todayTarget: number;
  isWeekendToday: boolean;
  remainingWeekdays: number;
  remainingWeekends: number;
}

export function calculateWeekendPlan(params: {
  pagesRemaining: number;
  startDate: string;
  ramadhanDays: number;
  strategy: PaceStrategy;
  udzurDays?: number;
  udzurStartDate?: string | null;
  udzurEndDate?: string | null;
  today?: Date;
}): WeekendPlanResult {
  const pagesRemaining = Math.max(0, Math.round(params.pagesRemaining));
  const todayRaw = params.today ?? new Date();
  const todayStart = new Date(todayRaw.getFullYear(), todayRaw.getMonth(), todayRaw.getDate());
  const start = parseDateLocal(params.startDate);
  const ramadhanDays = Math.max(1, params.ramadhanDays);
  const endDate = new Date(start.getFullYear(), start.getMonth(), start.getDate() + ramadhanDays - 1);

  const cursorStart = todayStart < start ? new Date(start.getTime()) : new Date(todayStart.getTime());
  const isWeekendToday = cursorStart.getDay() === 0 || cursorStart.getDay() === 6;
  const hasDateRange = Boolean(params.udzurStartDate && params.udzurEndDate);

  let remainingWeekdays = 0;
  let remainingWeekends = 0;

  if (cursorStart <= endDate) {
    const cur = new Date(cursorStart.getTime());
    while (cur <= endDate) {
      const k = getTodayDateKey(cur);
      if (!hasDateRange || !isDateInUdzurRange(k, params.udzurStartDate, params.udzurEndDate)) {
        const dow = cur.getDay();
        if (dow === 0 || dow === 6) remainingWeekends++;
        else remainingWeekdays++;
      }
      cur.setDate(cur.getDate() + 1);
    }
  } else {
    // Jika sudah melepasi tarikh tamat, anggar 1 hari aktif untuk baki
    if (isWeekendToday) remainingWeekends = 1;
    else remainingWeekdays = 1;
  }

  // Fallback jika semua baki hari bertindih dengan tempoh rehat
  if (remainingWeekdays + remainingWeekends === 0) {
    if (isWeekendToday) remainingWeekends = 1;
    else remainingWeekdays = 1;
  }

  // Jika pengguna guna bilangan hari udzur tanpa julat tarikh
  if (!hasDateRange && (params.udzurDays ?? 0) > 0) {
    const maxActive = Math.max(1, ramadhanDays - Math.min(ramadhanDays - 1, params.udzurDays ?? 0));
    const rawTotal = remainingWeekdays + remainingWeekends;
    if (rawTotal > maxActive) {
      const ratio = maxActive / rawTotal;
      remainingWeekends = Math.round(remainingWeekends * ratio);
      remainingWeekdays = Math.max(0, maxActive - remainingWeekends);
      if (remainingWeekdays + remainingWeekends === 0) {
        remainingWeekdays = 1;
      }
    }
  }

  const totalDays = Math.max(1, remainingWeekdays + remainingWeekends);

  if (pagesRemaining === 0) {
    return {
      weekdayTarget: 0,
      weekendTarget: 0,
      todayTarget: 0,
      isWeekendToday,
      remainingWeekdays,
      remainingWeekends,
    };
  }

  if (params.strategy === 'even' || remainingWeekends === 0 || remainingWeekdays === 0) {
    const even = Math.ceil(pagesRemaining / totalDays);
    return {
      weekdayTarget: even,
      weekendTarget: even,
      todayTarget: even,
      isWeekendToday,
      remainingWeekdays,
      remainingWeekends,
    };
  }

  // Boost Hujung Minggu: Sabtu & Ahad menampung 1.75x beban hari bekerja
  const weightSum = remainingWeekdays * 1 + remainingWeekends * 1.75;
  let weekdayTarget = Math.max(1, Math.floor(pagesRemaining / weightSum));
  let weekendTarget = Math.ceil(
    (pagesRemaining - weekdayTarget * remainingWeekdays) / remainingWeekends
  );

  // Pastikan hujung minggu tidak lebih ringan daripada hari bekerja
  while (weekendTarget < weekdayTarget && weekdayTarget > 1) {
    weekdayTarget--;
    weekendTarget = Math.ceil(
      (pagesRemaining - weekdayTarget * remainingWeekdays) / remainingWeekends
    );
  }

  return {
    weekdayTarget,
    weekendTarget,
    todayTarget: isWeekendToday ? weekendTarget : weekdayTarget,
    isWeekendToday,
    remainingWeekdays,
    remainingWeekends,
  };
}

export type IstiqamahDayState = 'done' | 'udzur' | 'missed' | 'today' | 'upcoming';

export interface IstiqamahDayCell {
  day: number;
  dateKey: string;
  state: IstiqamahDayState;
}

export interface IstiqamahGridResult {
  days: IstiqamahDayCell[];
  currentStreak: number;
  completedDays: number;
}

export function buildIstiqamahGrid(params: {
  startDate: string;
  ramadhanDays: number;
  loggedDates: string[];
  solatChecklist: SolatChecklistMap;
  isUdzurToday: boolean;
  udzurStartDate?: string | null;
  udzurEndDate?: string | null;
  today?: Date;
}): IstiqamahGridResult {
  const todayRaw = params.today ?? new Date();
  const todayStart = new Date(todayRaw.getFullYear(), todayRaw.getMonth(), todayRaw.getDate());
  const todayKey = getTodayDateKey(todayStart);
  const start = parseDateLocal(params.startDate);
  const totalDays = Math.max(1, Math.min(60, params.ramadhanDays));

  const activeDateSet = new Set<string>(params.loggedDates);
  for (const [dateKey, prayers] of Object.entries(params.solatChecklist ?? {})) {
    if (prayers && Object.values(prayers).some(Boolean)) {
      activeDateSet.add(dateKey);
    }
  }

  const days: IstiqamahDayCell[] = [];
  let completedDays = 0;

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = getTodayDateKey(d);
    const inUdzur = isDateInUdzurRange(key, params.udzurStartDate, params.udzurEndDate);
    let state: IstiqamahDayState;

    if (activeDateSet.has(key)) {
      state = 'done';
      completedDays++;
    } else if (inUdzur) {
      state = 'udzur';
    } else if (key === todayKey) {
      state = params.isUdzurToday ? 'udzur' : 'today';
    } else if (d < todayStart) {
      state = 'missed';
    } else {
      state = 'upcoming';
    }

    days.push({ day: i + 1, dateKey: key, state });
  }

  // Kira streak berturut-turut sehingga hari ini — hari Udzur tidak memutuskan streak
  let currentStreak = 0;
  let bridgedRestDays = 0;
  const cursor = new Date(todayStart.getTime());
  if (!activeDateSet.has(getTodayDateKey(cursor))) {
    const todayInRest =
      params.isUdzurToday ||
      isDateInUdzurRange(getTodayDateKey(cursor), params.udzurStartDate, params.udzurEndDate);
    if (!todayInRest) {
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  for (let step = 0; step < 90; step++) {
    const k = getTodayDateKey(cursor);
    if (activeDateSet.has(k)) {
      currentStreak++;
      bridgedRestDays = 0;
      cursor.setDate(cursor.getDate() - 1);
    } else if (
      bridgedRestDays < MAX_UDZUR_DAYS &&
      isDateInUdzurRange(k, params.udzurStartDate, params.udzurEndDate)
    ) {
      bridgedRestDays++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return { days, currentStreak, completedDays };
}

export interface CollectiveKhatamResult {
  totalPages: number;
  khatamCount: number;
  pagesIntoCurrentKhatam: number;
  nextKhatamProgressPct: number;
}

export function calculateCollectiveKhatam(members: MemberInfo[]): CollectiveKhatamResult {
  const totalPages = members.reduce((sum, m) => sum + Math.max(0, m.current_page), 0);
  const khatamCount = totalPages / TOTAL_MUSHAF_PAGES;
  const pagesIntoCurrentKhatam = totalPages % TOTAL_MUSHAF_PAGES;
  const nextKhatamProgressPct =
    totalPages > 0 && pagesIntoCurrentKhatam === 0
      ? 100
      : Math.round((pagesIntoCurrentKhatam / TOTAL_MUSHAF_PAGES) * 100);

  return {
    totalPages,
    khatamCount,
    pagesIntoCurrentKhatam,
    nextKhatamProgressPct,
  };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsDateTimeLocal(dateStr: string, timeHHMM: string): string {
  const [y, m, d] = dateStr.split('-').map((n) => n.padStart(2, '0'));
  const [hh, mm] = timeHHMM.split(':').map((n) => n.padStart(2, '0'));
  return `${y}${m}${d}T${hh || '06'}${mm || '00'}00`;
}

function formatIcsEndDateTimeLocal(dateStr: string, timeHHMM: string, minsToAdd: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, (mm || 0) + minsToAdd, 0);
  const fy = String(dt.getFullYear()).padStart(4, '0');
  const fm = String(dt.getMonth() + 1).padStart(2, '0');
  const fd = String(dt.getDate()).padStart(2, '0');
  const fhh = String(dt.getHours()).padStart(2, '0');
  const fmm = String(dt.getMinutes()).padStart(2, '0');
  return `${fy}${fm}${fd}T${fhh}${fmm}00`;
}

export function generateRamadhanCalendarIcs(params: {
  roomName: string;
  startDate: string;
  ramadhanDays: number;
  morningTime: string;
  nightTime: string;
  lang: Lang;
}): string {
  const count = Math.max(1, Math.min(60, params.ramadhanDays));
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const safeRoom = escapeIcsText(params.roomName);

  const morningSummary =
    params.lang === 'en'
      ? `Morning Quran Recitation — ${safeRoom}`
      : `Bacaan Al-Quran Pagi — ${safeRoom}`;
  const morningDesc =
    params.lang === 'en'
      ? 'A gentle reminder to read 4 pages after Fajr prayer.'
      : 'Peringatan harian untuk membaca 4 muka surat selepas solat Subuh.';

  const nightSummary =
    params.lang === 'en'
      ? `Evening Quran Recitation — ${safeRoom}`
      : `Bacaan Al-Quran Malam — ${safeRoom}`;
  const nightDesc =
    params.lang === 'en'
      ? 'Complete today’s recitation target and update your progress.'
      : 'Lengkapkan sasaran bacaan hari ini dan kemas kini kemajuan anda.';

  const buildEvent = (uid: string, time: string, summary: string, description: string) => [
    'BEGIN:VEVENT',
    `UID:${uid}@gengkhatam`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${formatIcsDateTimeLocal(params.startDate, time)}`,
    `DTEND:${formatIcsEndDateTimeLocal(params.startDate, time, 20)}`,
    `RRULE:FREQ=DAILY;COUNT=${count}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT5M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'END:VEVENT',
  ];

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GengKhatam//Ramadhan Recitation Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...buildEvent(`morning-${params.startDate}`, params.morningTime, morningSummary, morningDesc),
    ...buildEvent(`night-${params.startDate}`, params.nightTime, nightSummary, nightDesc),
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadIcsFile(icsContent: string, filename: string): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// -----------------------------------------------------------------------------
// Google Meet-style Room Code & Invite Link Helpers
// -----------------------------------------------------------------------------

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
}

export function formatRoomCodeDisplay(code: string): string {
  const clean = normalizeRoomCode(code);
  if (clean.length === 6) {
    return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  }
  return clean;
}

export function generateMeetRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  let partA = '';
  let partB = '';
  for (let i = 0; i < 3; i++) {
    partA += letters[Math.floor(Math.random() * letters.length)];
    partB += digits[Math.floor(Math.random() * digits.length)];
  }
  return `${partA}-${partB}`;
}

export function buildRoomInviteUrl(roomCode: string): string {
  const clean = normalizeRoomCode(roomCode);
  if (typeof window === 'undefined') return `?room=${clean}`;
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('room', clean);
  return url.toString();
}

const VALID_SOLAT_KEYS: SolatKey[] = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak'];

export function pruneSolatChecklist(
  checklist: SolatChecklistMap | null | undefined,
  maxDaysToKeep = 75,
  today: Date = new Date()
): SolatChecklistMap {
  if (!checklist || typeof checklist !== 'object') return {};

  const safeMaxDays = Math.max(1, Math.min(80, Math.floor(maxDaysToKeep)));
  const cutoffDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (safeMaxDays - 1));
  const cutoffKey = getTodayDateKey(cutoffDate);

  const candidates: Array<{ dateKey: string; dayMap: Partial<Record<SolatKey, boolean>> }> = [];

  for (const [dateKey, rawDay] of Object.entries(checklist)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || dateKey < cutoffKey) continue;
    if (!rawDay || typeof rawDay !== 'object') continue;

    const cleanedDay: Partial<Record<SolatKey, boolean>> = {};
    let hasDone = false;
    for (const key of VALID_SOLAT_KEYS) {
      if (rawDay[key] === true) {
        cleanedDay[key] = true;
        hasDone = true;
      }
    }

    if (hasDone) {
      candidates.push({ dateKey, dayMap: cleanedDay });
    }
  }

  candidates.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const kept = candidates.slice(0, safeMaxDays).reverse();

  const result: SolatChecklistMap = {};
  for (const item of kept) {
    result[item.dateKey] = item.dayMap;
  }
  return result;
}
