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

// Exact Mushaf Madinah 604-page Juzuk boundary checks (shared pages)
const juz3 = q.JUZUK_LIST.find((j) => j.number === 3);
const juz7 = q.JUZUK_LIST.find((j) => j.number === 7);
const juz11 = q.JUZUK_LIST.find((j) => j.number === 11);
const juz25 = q.JUZUK_LIST.find((j) => j.number === 25);
assert.equal(juz3.startPage, 42);
assert.equal(juz3.endPage, 62);
assert.equal(juz7.startPage, 121);
assert.equal(juz7.endPage, 141);
assert.equal(q.getJuzukFromPage(121), 7);
assert.equal(juz11.startPage, 201);
assert.equal(juz11.endPage, 221);
assert.equal(q.getJuzukFromPage(201), 11);
assert.equal(juz25.startPage, 482);
assert.equal(juz25.endPage, 502);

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

const doneMulti = q.calculatePacing({
  currentPage: 604,
  targetKhatam: 2,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  isUdzur: false,
  udzurDays: 0,
  today: new Date(2027, 1, 25),
});
assert.equal(doneMulti.status, 'completed');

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

const lateIcs = q.generateRamadhanCalendarIcs({
  roomName: 'Kumpulan Khatam Keluarga',
  startDate: '2027-02-08',
  ramadhanDays: 30,
  morningTime: '06:15',
  nightTime: '23:50',
  lang: 'ms',
});
assert.match(lateIcs, /DTSTART:20270208T235000/);
assert.match(lateIcs, /DTEND:20270209T001000/);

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

const zeroMembers = [{ ...summaryMembers[0], current_page: 0 }];
const zeroSummaryMs = q.generateWhatsAppSummary(summaryRoom, zeroMembers, summaryTadarus, new Date(2027, 1, 10), 'ms');
assert.ok(!zeroSummaryMs.includes('Juzuk 0'), 'Should never display Juzuk 0');
assert.match(zeroSummaryMs, /Belum bermula/);
const zeroSummaryEn = q.generateWhatsAppSummary(summaryRoom, zeroMembers, summaryTadarus, new Date(2027, 1, 10), 'en');
assert.ok(!zeroSummaryEn.includes('Juzuk 0'), 'Should never display Juzuk 0');
assert.match(zeroSummaryEn, /Not started/);

// 10. Google Meet-style Room Code Helpers
assert.equal(q.normalizeRoomCode('kht-482'), 'KHT482');
assert.equal(q.formatRoomCodeDisplay('KHT482'), 'KHT-482');
const genCode = q.generateMeetRoomCode();
assert.match(genCode, /^[A-Z]{3}-[2-9]{3}$/);

// 11. External Mushaf Link Resolver (iOS & Android PWA / Browser)
const extSourcePath = path.resolve('src/lib/externalLink.ts');
const extTsCode = fs.readFileSync(extSourcePath, 'utf8');
const { outputText: extOutputText } = ts.transpileModule(extTsCode, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const extDataUrl = `data:text/javascript;base64,${Buffer.from(extOutputText, 'utf8').toString('base64')}`;
const ext = await import(extDataUrl);

const targetMushaf = 'https://quran.com/page/42';

// 11.1 Normal iPhone Safari -> native new tab
assert.deepEqual(
  ext.resolveExternalNavigation(targetMushaf, {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1',
    isStandalone: false,
  }),
  { mode: 'native_new_tab', href: targetMushaf }
);

// 11.2 Normal iPhone Chrome -> native new tab
assert.deepEqual(
  ext.resolveExternalNavigation(targetMushaf, {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
    isStandalone: false,
  }),
  { mode: 'native_new_tab', href: targetMushaf }
);

// 11.3 iPhone Standalone PWA on iOS 18 -> x-safari- redirect
assert.deepEqual(
  ext.resolveExternalNavigation(targetMushaf, {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
    isStandalone: true,
  }),
  { mode: 'redirect', href: `x-safari-${targetMushaf}` }
);

// 11.4 iPhone Standalone PWA on older iOS 16 -> safe fallback native new tab
assert.deepEqual(
  ext.resolveExternalNavigation(targetMushaf, {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
    isStandalone: true,
  }),
  { mode: 'native_new_tab', href: targetMushaf }
);

// 11.5 iPhone WhatsApp in-app browser on iOS 18 -> x-safari- redirect
assert.deepEqual(
  ext.resolveExternalNavigation(targetMushaf, {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 WhatsApp/2.25.1',
    isStandalone: false,
  }),
  { mode: 'redirect', href: `x-safari-${targetMushaf}` }
);

// 11.6 Android Chrome Standalone PWA -> intent targeting com.android.chrome with fallback
const androidChromePwa = ext.resolveExternalNavigation(targetMushaf, {
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  isStandalone: true,
});
assert.equal(androidChromePwa.mode, 'redirect');
assert.ok(androidChromePwa.href.startsWith('intent://quran.com/page/42#Intent;scheme=https;'));
assert.ok(androidChromePwa.href.includes('package=com.android.chrome;'));
assert.ok(
  androidChromePwa.href.includes(
    `S.browser_fallback_url=${encodeURIComponent(targetMushaf)};end`
  )
);

// 11.7 Android Samsung Internet Standalone PWA -> intent targeting Samsung browser
const androidSamsungPwa = ext.resolveExternalNavigation(targetMushaf, {
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
  isStandalone: true,
});
assert.equal(androidSamsungPwa.mode, 'redirect');
assert.ok(androidSamsungPwa.href.includes('package=com.sec.android.app.sbrowser;'));

// 11.8 Android WebView -> intent without hardcoded Chrome package, with fallback
const androidWebView = ext.resolveExternalNavigation(targetMushaf, {
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UQ1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36',
  isStandalone: false,
});
assert.equal(androidWebView.mode, 'redirect');
assert.ok(!androidWebView.href.includes('package=com.android.chrome;'));
assert.ok(androidWebView.href.includes('S.browser_fallback_url='));

// 11.9 Normal Android Chrome & Desktop -> native new tab
assert.deepEqual(
  ext.resolveExternalNavigation(targetMushaf, {
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    isStandalone: false,
  }),
  { mode: 'native_new_tab', href: targetMushaf }
);
assert.deepEqual(
  ext.resolveExternalNavigation(targetMushaf, {
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    isStandalone: false,
  }),
  { mode: 'native_new_tab', href: targetMushaf }
);

// 12. Liquid Glass BottomNav Physics
const physSourcePath = path.resolve('src/lib/liquidNavPhysics.ts');
const physTsCode = fs.readFileSync(physSourcePath, 'utf8');
const { outputText: physOutputText } = ts.transpileModule(physTsCode, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const physDataUrl = `data:text/javascript;base64,${Buffer.from(physOutputText, 'utf8').toString('base64')}`;
const phys = await import(physDataUrl);

// 4 tabs across 400px track -> slotWidth = 100px, maxX = 300px
const leftCenter = phys.computeLiquidDragTarget({
  clientX: 50,
  trackLeft: 0,
  trackWidth: 400,
  tabCount: 4,
});
assert.equal(leftCenter.previewIndex, 0);
assert.equal(leftCenter.x, 0);

const midSlot = phys.computeLiquidDragTarget({
  clientX: 250,
  trackLeft: 0,
  trackWidth: 400,
  tabCount: 4,
});
assert.equal(midSlot.previewIndex, 2);
assert.equal(midSlot.x, 200);

const rightCenter = phys.computeLiquidDragTarget({
  clientX: 350,
  trackLeft: 0,
  trackWidth: 400,
  tabCount: 4,
});
assert.equal(rightCenter.previewIndex, 3);
assert.equal(rightCenter.x, 300);

const overLeft = phys.computeLiquidDragTarget({
  clientX: -500,
  trackLeft: 0,
  trackWidth: 400,
  tabCount: 4,
});
assert.equal(overLeft.previewIndex, 0);
assert.ok(overLeft.x < 0 && overLeft.x >= -14.001, `Expected soft left overpull, got ${overLeft.x}`);

const overRight = phys.computeLiquidDragTarget({
  clientX: 1200,
  trackLeft: 0,
  trackWidth: 400,
  tabCount: 4,
});
assert.equal(overRight.previewIndex, 3);
assert.ok(overRight.x > 300 && overRight.x <= 314.001, `Expected soft right overpull, got ${overRight.x}`);

assert.equal(phys.resolveTabIndexFromClientX(-40, 0, 400, 4), 0);
assert.equal(phys.resolveTabIndexFromClientX(10, 0, 400, 4), 0);
assert.equal(phys.resolveTabIndexFromClientX(150, 0, 400, 4), 1);
assert.equal(phys.resolveTabIndexFromClientX(299, 0, 400, 4), 2);
assert.equal(phys.resolveTabIndexFromClientX(310, 0, 400, 4), 3);
assert.equal(phys.resolveTabIndexFromClientX(999, 0, 400, 4), 3);

assert.deepEqual(phys.computeLiquidScale(0, 0), { scaleX: 1, scaleY: 1 });
const activeScale = phys.computeLiquidScale(1, 20);
assert.ok(activeScale.scaleX > 1.1, `Expected magnified scaleX > 1.1, got ${activeScale.scaleX}`);
assert.ok(activeScale.scaleY > 1.15, `Expected magnified scaleY > 1.15, got ${activeScale.scaleY}`);

// 13. Solat Checklist Auto-Pruning (Long-Term 8KB Guard)
const endPruneDate = new Date(2027, 5, 30); // 2027-06-30
const bloatedChecklist = {
  '2027-06-29': { subuh: false, zohor: false },
  '2027-06-28': {},
};
for (let i = 0; i < 120; i++) {
  const d = new Date(2027, 5, 30 - i);
  const key = q.getTodayDateKey(d);
  if (key === '2027-06-29' || key === '2027-06-28') continue;
  bloatedChecklist[key] = {
    subuh: true,
    zohor: true,
    asar: true,
    maghrib: true,
    isyak: true,
  };
}
const prunedChecklist = q.pruneSolatChecklist(bloatedChecklist, 75, endPruneDate);
const prunedKeys = Object.keys(prunedChecklist);
assert.equal(prunedKeys.length, 73, 'Empty/false days dropped within 75-day window');
assert.equal(prunedChecklist['2027-06-29'], undefined, 'All-false day must be dropped');
assert.equal(prunedChecklist['2027-06-28'], undefined, 'Empty day must be dropped');
assert.equal(prunedChecklist['2027-06-30'].isyak, true, 'Latest day preserved');

const fullChecklist120 = {};
for (let i = 0; i < 120; i++) {
  const d = new Date(2027, 5, 30 - i);
  fullChecklist120[q.getTodayDateKey(d)] = {
    subuh: true,
    zohor: true,
    asar: true,
    maghrib: true,
    isyak: true,
  };
}
const prunedFull = q.pruneSolatChecklist(fullChecklist120, 75, endPruneDate);
assert.equal(Object.keys(prunedFull).length, 75, 'Must keep exactly 75 most recent days');
assert.ok('2027-06-30' in prunedFull, 'Must preserve today');
assert.ok(!('2027-04-16' in prunedFull), 'Must drop day 76+');
const pgSimulatedBytes = JSON.stringify(prunedFull).replace(/:/g, ': ').replace(/,/g, ', ').length;
assert.ok(
  pgSimulatedBytes < 8192,
  `Expected simulated Postgres jsonb::text < 8192 bytes, got ${pgSimulatedBytes}`
);

// 14. Offline Queue, Conflict Detection & Optimistic State
const offSourcePath = path.resolve('src/lib/offlineCache.ts');
const offTsCode = fs.readFileSync(offSourcePath, 'utf8');
const { outputText: offOutputText } = ts.transpileModule(offTsCode, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const offDataUrl = `data:text/javascript;base64,${Buffer.from(offOutputText, 'utf8').toString('base64')}`;
const off = await import(offDataUrl);

assert.equal(off.isLikelyNetworkError(new Error('Failed to fetch'), true), true);
assert.equal(off.isLikelyNetworkError(new Error('Load failed'), true), true);
assert.equal(off.isLikelyNetworkError(new Error('NetworkError when attempting to fetch'), true), true);
assert.equal(off.isLikelyNetworkError(new Error('Anything'), false), true);
assert.equal(off.isLikelyNetworkError(new Error('Juzuk 12 sudah dipilih oleh Abu'), true), false);
assert.equal(off.isLikelyNetworkError(new Error('Sesi telah tamat tempoh.'), true), false);

const claimOp = { roundNumber: 1, juzukNumber: 5, action: 'claim', queuedAt: '2027-02-05T08:00:00Z' };
const completeOp = { roundNumber: 1, juzukNumber: 5, action: 'complete', queuedAt: '2027-02-05T09:00:00Z' };
const releaseOp = { roundNumber: 1, juzukNumber: 5, action: 'release', queuedAt: '2027-02-05T10:00:00Z' };
const otherOp = { roundNumber: 1, juzukNumber: 9, action: 'complete', queuedAt: '2027-02-05T08:30:00Z' };

assert.deepEqual(off.enqueueTadarusOp([claimOp], releaseOp), [], 'Offline claim + release must cancel');
assert.deepEqual(
  off.enqueueTadarusOp([claimOp], completeOp),
  [claimOp, completeOp],
  'Offline claim + complete must remain ordered'
);
assert.deepEqual(
  off.enqueueTadarusOp([claimOp, completeOp], releaseOp),
  [],
  'Offline claim + complete + release must cancel'
);
assert.deepEqual(
  off.enqueueTadarusOp([completeOp], releaseOp),
  [releaseOp],
  'Server-owned complete replaced by release'
);
assert.deepEqual(
  off.enqueueTadarusOp([otherOp, claimOp], releaseOp),
  [otherOp],
  'Cancelling one juzuk must keep other juzuks intact'
);

const baseOfflineState = {
  room: summaryRoom,
  me: summaryMembers[0],
  members: summaryMembers,
  tadarus: [
    {
      id: 't-5',
      round_number: 2,
      juzuk_number: 5,
      status: 'available',
      claimed_by_member_id: null,
      claimed_by_name: null,
      claimed_at: null,
      completed_at: null,
    },
  ],
  recent_logs: [],
  my_logged_dates: ['2027-02-09'],
};

const optProgress = off.applyOptimisticProgress(baseOfflineState, {
  currentPage: 204,
  targetKhatam: 1,
  solatChecklist: { '2027-02-10': { subuh: true } },
  bookmarkNote: 'Ayat 10',
  isUdzur: false,
  udzurDays: 0,
  updatedAt: '2027-02-10T06:00:00',
});
assert.equal(optProgress.me.current_page, 204);
assert.equal(optProgress.members[0].current_page, 204);
assert.ok(optProgress.my_logged_dates.includes('2027-02-10'));

const optClaim = off.applyOptimisticTadarus(optProgress, {
  roundNumber: 2,
  juzukNumber: 5,
  action: 'claim',
  queuedAt: '2027-02-10T06:05:00Z',
});
assert.equal(optClaim.tadarus[0].status, 'in_progress');
assert.equal(optClaim.tadarus[0].claimed_by_member_id, 'm1');
const optComplete = off.applyOptimisticTadarus(optClaim, {
  roundNumber: 2,
  juzukNumber: 5,
  action: 'complete',
  queuedAt: '2027-02-10T07:05:00Z',
});
assert.equal(optComplete.tadarus[0].status, 'completed');
const optRelease = off.applyOptimisticTadarus(optComplete, {
  roundNumber: 2,
  juzukNumber: 5,
  action: 'release',
  queuedAt: '2027-02-10T08:05:00Z',
});
assert.equal(optRelease.tadarus[0].status, 'available');
assert.equal(optRelease.tadarus[0].claimed_by_member_id, null);

// Queue mismatch guard
const mismatched = off.applyPendingQueueToState(baseOfflineState, {
  roomCode: 'OTHER99',
  memberId: 'm1',
  pendingProgress: {
    currentPage: 500,
    targetKhatam: 1,
    solatChecklist: {},
    bookmarkNote: '',
    isUdzur: false,
    udzurDays: 0,
    updatedAt: '2027-02-10T06:00:00',
  },
  pendingTadarus: [],
});
assert.equal(mismatched.me.current_page, 200, 'Mismatched room queue must be ignored');

// 15. Udzur Date Range, Early End, Extension, Pacing & Streak Bridge
const uStart = '2027-02-05';
const uEnd = '2027-02-11'; // 7 inclusive days
assert.equal(q.countInclusiveDays(uStart, uEnd), 7);
assert.equal(q.isMemberUdzurToday({ is_udzur: false, udzur_start_date: uStart, udzur_end_date: uEnd }, new Date(2027, 1, 5)), true);
assert.equal(q.isMemberUdzurToday({ is_udzur: false, udzur_start_date: uStart, udzur_end_date: uEnd }, new Date(2027, 1, 8)), true);
assert.equal(q.isMemberUdzurToday({ is_udzur: true, udzur_start_date: uStart, udzur_end_date: uEnd }, new Date(2027, 1, 12)), false, 'Must auto-exit udzur day after end date even if legacy flag true');

const uPacing = q.calculatePacing({
  currentPage: 0,
  targetKhatam: 1,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  isUdzur: true,
  udzurDays: 7,
  udzurStartDate: uStart,
  udzurEndDate: uEnd,
  today: new Date(2027, 1, 5),
});
assert.equal(uPacing.status, 'udzur');
assert.equal(uPacing.activeTotalDays, 23);

const uEvenPlan = q.calculateWeekendPlan({
  pagesRemaining: 604,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  strategy: 'even',
  udzurDays: 7,
  udzurStartDate: uStart,
  udzurEndDate: uEnd,
  today: new Date(2027, 1, 1),
});
assert.equal(uEvenPlan.remainingWeekdays + uEvenPlan.remainingWeekends, 23);
assert.equal(uEvenPlan.todayTarget, Math.ceil(604 / 23));

const uWeekendPlan = q.calculateWeekendPlan({
  pagesRemaining: 604,
  startDate: '2027-02-01',
  ramadhanDays: 30,
  strategy: 'weekend',
  udzurDays: 7,
  udzurStartDate: uStart,
  udzurEndDate: uEnd,
  today: new Date(2027, 1, 1),
});
assert.ok(
  uWeekendPlan.remainingWeekdays * uWeekendPlan.weekdayTarget +
    uWeekendPlan.remainingWeekends * uWeekendPlan.weekendTarget >=
    604,
  'Weekend plan with udzur must cover all remaining pages'
);

const endedEarlyMid = q.computeEndUdzurEarly(uStart, uEnd, new Date(2027, 1, 9));
assert.equal(endedEarlyMid.isUdzur, false);
assert.equal(endedEarlyMid.udzurStartDate, uStart);
assert.equal(endedEarlyMid.udzurEndDate, '2027-02-08');
assert.equal(endedEarlyMid.udzurDays, 4);

const endedEarlyDay1 = q.computeEndUdzurEarly(uStart, uEnd, new Date(2027, 1, 5));
assert.equal(endedEarlyDay1.udzurDays, 0);
assert.equal(endedEarlyDay1.udzurStartDate, null);
assert.equal(endedEarlyDay1.udzurEndDate, null);

const extended = q.computeExtendUdzurByOneDay(uStart, uEnd, new Date(2027, 1, 11));
assert.equal(extended.udzurEndDate, '2027-02-12');
assert.equal(extended.udzurDays, 8);
assert.equal(q.computeExtendUdzurByOneDay('2027-02-01', '2027-02-15', new Date(2027, 1, 15)), null, 'Must cap at 15 days');

const uGrid = q.buildIstiqamahGrid({
  startDate: '2027-02-01',
  ramadhanDays: 30,
  loggedDates: ['2027-02-03', '2027-02-04', '2027-02-12'],
  solatChecklist: {},
  isUdzurToday: false,
  udzurStartDate: uStart,
  udzurEndDate: uEnd,
  today: new Date(2027, 1, 12),
});
assert.equal(uGrid.days[4].state, 'udzur', '2027-02-05 should be marked udzur');
assert.equal(uGrid.days[10].state, 'udzur', '2027-02-11 should be marked udzur');
assert.equal(uGrid.currentStreak, 3, 'Udzur range must bridge streak without inflating count');

console.log('ALL QURAN DATA, WEEKEND PLAN, ISTIQAMAH, COLLECTIVE, ICS, ROOM CODE, EXTERNAL LINK, LIQUID NAV PHYSICS, CHECKLIST PRUNE, OFFLINE QUEUE, UDZUR CALENDAR & BILINGUAL CHECKS PASSED!');
