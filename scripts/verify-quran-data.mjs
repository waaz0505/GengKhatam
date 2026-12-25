import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// Transpile src/data/quranData.ts in memory so tests run directly against real source
const sourcePath = path.resolve('src/data/quranData.ts');
const tsCode = fs.readFileSync(sourcePath, 'utf8');
const { outputText } = ts.transpileModule(tsCode, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});

const dataUrl = `data:text/javascript;base64,${Buffer.from(outputText, 'utf8').toString('base64')}`;
const q = await import(dataUrl);

// 1. Juzuk boundaries (Mushaf Madinah 604 pages)
assert.equal(q.JUZUK_LIST.length, 30, 'Harus ada tepat 30 Juzuk');
assert.equal(q.SURAH_LIST.length, 114, 'Harus ada tepat 114 Surah');
assert.equal(q.getJuzukFromPage(0), 0);
assert.equal(q.getJuzukFromPage(1), 1);
assert.equal(q.getJuzukFromPage(21), 1);
assert.equal(q.getJuzukFromPage(22), 2);
assert.equal(q.getJuzukFromPage(581), 29);
assert.equal(q.getJuzukFromPage(582), 30);
assert.equal(q.getJuzukFromPage(604), 30);

// 2. Surah lookups & Quran.com page URL
assert.equal(q.getSurahFromPage(1).name, 'Al-Fatihah');
assert.equal(q.getSurahFromPage(50).name, 'Ali Imran');
assert.equal(q.getSurahFromPage(604).name, 'An-Nas');
assert.equal(q.getQuranComPageUrl(0), 'https://quran.com/page/1');
assert.equal(q.getQuranComPageUrl(152), 'https://quran.com/page/152');
assert.equal(q.getQuranComPageUrl(999), 'https://quran.com/page/604');

// 3. Pacing — Pre-Ramadhan, On-Track, Ahead, Behind, Udzur, Completed
const pre = q.calculatePacing({
  currentPage: 0,
  targetKhatam: 1,
  startDate: '2027-02-10',
  ramadhanDays: 30,
  isUdzur: false,
  udzurDays: 0,
  today: new Date(2027, 1, 5),
});
assert.equal(pre.isPreRamadhan, true);
assert.equal(pre.daysUntilStart, 5);
assert.equal(pre.dailyTargetNew, 21);

const onTrack = q.calculatePacing({
  currentPage: 201,
  targetKhatam: 1,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  isUdzur: false,
  udzurDays: 0,
  today: new Date(2027, 1, 10),
  lang: 'ms',
});
const onTrackEn = q.calculatePacing({
  currentPage: 201,
  targetKhatam: 1,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  isUdzur: false,
  udzurDays: 0,
  today: new Date(2027, 1, 10),
  lang: 'en',
});
assert.equal(onTrack.statusLabel, 'Mengikut Jadual');
assert.equal(onTrackEn.statusLabel, 'On Schedule');

const behind = q.calculatePacing({
  currentPage: 120,
  targetKhatam: 1,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  isUdzur: false,
  udzurDays: 0,
  today: new Date(2027, 1, 10),
});
assert.equal(behind.status, 'behind');
assert.equal(behind.pagesRemaining, 484);

const udzur = q.calculatePacing({
  currentPage: 120,
  targetKhatam: 1,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  isUdzur: true,
  udzurDays: 5,
  today: new Date(2027, 1, 10),
});
assert.equal(udzur.status, 'udzur');
assert.equal(udzur.activeTotalDays, 25);

const done = q.calculatePacing({
  currentPage: 604,
  targetKhatam: 1,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  isUdzur: false,
  udzurDays: 0,
  today: new Date(2027, 1, 25),
});
assert.equal(done.status, 'completed');
assert.equal(done.percentComplete, 100);

// 4. Weekend Catch-Up Planner
const evenPlan = q.calculateWeekendPlan({
  pagesRemaining: 400,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  strategy: 'even',
  today: new Date(2027, 1, 10),
});
assert.equal(evenPlan.weekdayTarget, evenPlan.weekendTarget);

const weekendPlan = q.calculateWeekendPlan({
  pagesRemaining: 400,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  strategy: 'weekend',
  today: new Date(2027, 1, 10),
});
assert.ok(weekendPlan.weekendTarget >= weekendPlan.weekdayTarget, 'Weekend target >= weekday target');
assert.ok(
  weekendPlan.remainingWeekdays * weekendPlan.weekdayTarget +
    weekendPlan.remainingWeekends * weekendPlan.weekendTarget >=
    400,
  'Planned total must cover all remaining pages'
);

// 5. Reading time estimator
assert.equal(q.estimateReadingMinutes(20, 'slow'), 40);
assert.equal(q.estimateReadingMinutes(20, 'medium'), 26);
assert.equal(q.estimateReadingMinutes(20, 'fast'), 18);
assert.equal(q.estimateReadingMinutes(0, 'medium'), 0);

// 6. 30-Day Istiqamah Grid & Streak
const grid = q.buildIstiqamahGrid({
  startDate: '2027-02-01',
  ramadhanDays: 30,
  loggedDates: ['2027-02-01', '2027-02-03', '2027-02-04', '2027-02-05'],
  solatChecklist: { '2027-02-02': { subuh: true } },
  isUdzurToday: false,
  today: new Date(2027, 1, 5),
});
assert.equal(grid.days.length, 30);
assert.equal(grid.completedDays, 5);
assert.equal(grid.currentStreak, 5);
assert.equal(grid.days[5].state, 'upcoming');

// 7. Collective Khatam Counter
const collective = q.calculateCollectiveKhatam([
  { current_page: 604 },
  { current_page: 302 },
]);
assert.equal(collective.totalPages, 906);
assert.equal(collective.khatamCount, 1.5);
assert.equal(collective.nextKhatamProgressPct, 50);

// 8. RFC 5545 .ics Calendar Export
const ics = q.generateRamadhanCalendarIcs({
  roomName: 'Kumpulan Khatam Keluarga',
  startDate: '2027-02-08',
  ramadhanDays: 30,
  morningTime: '06:15',
  nightTime: '22:00',
  lang: 'ms',
});
assert.match(ics, /BEGIN:VCALENDAR/);
assert.match(ics, /RRULE:FREQ=DAILY;COUNT=30/);
assert.match(ics, /BEGIN:VALARM/);
assert.match(ics, /DTSTART:20270208T061500/);
assert.match(ics, /DTSTART:20270208T220000/);
assert.match(ics, /END:VCALENDAR/);

// 9. Relative times & WhatsApp summary (ms & en)
assert.equal(q.formatRelativeTime(new Date(Date.now() - 120_000).toISOString(), 'ms'), '2 minit lepas');
assert.equal(q.formatRelativeTime(new Date(Date.now() - 120_000).toISOString(), 'en'), '2m ago');

const summaryRoom = {
  id: 'r1',
  room_code: 'KHATAM27',
  room_name: 'Kumpulan Khatam 2027',
  ramadhan_days: 30,
  start_date: '2027-02-01',
  tadarus_round: 2,
  is_locked: false,
  created_at: '2027-02-01T00:00:00Z',
};
const summaryMembers = [
  {
    id: 'm1',
    display_name: 'Hafiz',
    role: 'admin',
    current_page: 200,
    target_khatam: 1,
    solat_checklist: {},
    bookmark_note: '',
    is_udzur: false,
    udzur_days: 0,
    last_updated_at: '2027-02-10T08:00:00Z',
    created_at: '2027-02-01T00:00:00Z',
  },
];
const summaryTadarus = Array.from({ length: 30 }, (_, i) => ({
  id: `t-${i + 1}`,
  round_number: 2,
  juzuk_number: i + 1,
  status: i < 10 ? 'completed' : i < 12 ? 'in_progress' : 'available',
  claimed_by_member_id: null,
  claimed_by_name: null,
  claimed_at: null,
  completed_at: null,
}));

const summaryMs = q.generateWhatsAppSummary(summaryRoom, summaryMembers, summaryTadarus, new Date(2027, 1, 10), 'ms');
assert.match(summaryMs, /Kumpulan Khatam 2027/);
assert.match(summaryMs, /Hafiz: Juzuk 10/);
assert.match(summaryMs, /Pusingan 2/);

const summaryEn = q.generateWhatsAppSummary(summaryRoom, summaryMembers, summaryTadarus, new Date(2027, 1, 10), 'en');
assert.match(summaryEn, /Individual Khatam Progress/);
assert.match(summaryEn, /Round 2/);

// 10. Google Meet-style Room Code Helpers
assert.equal(q.normalizeRoomCode('kht-482'), 'KHT482');
assert.equal(q.formatRoomCodeDisplay('KHT482'), 'KHT-482');
const genCode = q.generateMeetRoomCode();
assert.match(genCode, /^[A-Z]{3}-[2-9]{3}$/);

console.log('ALL QURAN DATA, WEEKEND PLAN, ISTIQAMAH, COLLECTIVE, ICS, ROOM CODE & BILINGUAL CHECKS PASSED!');
