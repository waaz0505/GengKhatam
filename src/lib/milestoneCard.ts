import { TOTAL_MUSHAF_PAGES, getJuzukFromPage, getSurahFromPage } from '../data/quranData';
import type { Lang } from '../i18n/translations';

export interface MilestoneCardData {
  roomName: string;
  memberName: string;
  currentPage: number;
  streakDays: number;
  lang: Lang;
  date?: Date;
}

function getMilestoneHeadline(page: number, lang: Lang): string {
  if (page >= TOTAL_MUSHAF_PAGES) {
    return lang === 'en' ? 'Khatam Al-Quran' : 'Khatam Al-Quran';
  }
  if (page >= 302) {
    return lang === 'en' ? 'Past Halfway' : 'Melepasi Separuh';
  }
  if (page >= 202) {
    return lang === 'en' ? 'Steady Momentum' : 'Rentak Istiqamah';
  }
  if (page > 0) {
    return lang === 'en' ? 'Recitation Journey' : 'Perjalanan Tilawah';
  }
  return lang === 'en' ? 'Ready to Begin' : 'Sedia Bermula';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderMilestoneCard(
  canvas: HTMLCanvasElement,
  data: MilestoneCardData
): HTMLCanvasElement {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { roomName, memberName, currentPage, streakDays, lang } = data;
  const clamped = Math.max(0, Math.min(TOTAL_MUSHAF_PAGES, Math.round(currentPage)));
  const pct = Math.min(100, Math.round((clamped / TOTAL_MUSHAF_PAGES) * 100));
  const juzuk = getJuzukFromPage(clamped);
  const surah = getSurahFromPage(clamped);
  const dateObj = data.date ?? new Date();
  const dateText = dateObj.toLocaleDateString(lang === 'en' ? 'en-MY' : 'ms-MY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // Deep nocturnal emerald background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0C3529');
  bg.addColorStop(0.55, '#09261D');
  bg.addColorStop(1, '#061A14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft golden ambient glow
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.38, 40, W * 0.5, H * 0.38, 560);
  glow.addColorStop(0, 'rgba(212, 174, 94, 0.22)');
  glow.addColorStop(0.6, 'rgba(42, 140, 108, 0.08)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outer ornamental frame
  ctx.strokeStyle = 'rgba(212, 174, 94, 0.42)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 42);
  ctx.stroke();

  // Inner frosted glass card
  ctx.fillStyle = 'rgba(255, 253, 249, 0.06)';
  drawRoundedRect(ctx, 96, 130, W - 192, H - 260, 40);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brand Eyebrow
  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4AE5E';
  ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('GENGKHATAM', W / 2, 232);

  // Room Name
  ctx.fillStyle = 'rgba(243, 239, 230, 0.72)';
  ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(roomName, W / 2, 282);

  // Decorative hairline
  ctx.strokeStyle = 'rgba(212, 174, 94, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 90, 332);
  ctx.lineTo(W / 2 + 90, 332);
  ctx.stroke();

  // Milestone Title
  ctx.fillStyle = '#F7F4EC';
  ctx.font = '600 66px Georgia, "Newsreader", serif';
  ctx.fillText(getMilestoneHeadline(clamped, lang), W / 2, 440);

  // Member Name
  ctx.fillStyle = '#D4AE5E';
  ctx.font = '600 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(memberName, W / 2, 512);

  // Big Page Counter
  ctx.fillStyle = '#FCFBF7';
  ctx.font = '600 184px Georgia, "Newsreader", serif';
  ctx.fillText(String(clamped), W / 2, 725);

  ctx.fillStyle = 'rgba(214, 228, 221, 0.85)';
  ctx.font = '500 36px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    lang === 'en'
      ? `of ${TOTAL_MUSHAF_PAGES} pages`
      : `daripada ${TOTAL_MUSHAF_PAGES} muka surat`,
    W / 2,
    788
  );

  // Juzuk & Surah
  ctx.fillStyle = '#E9E2D2';
  ctx.font = '500 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    clamped === 0
      ? lang === 'en'
        ? 'Beginning of Mushaf'
        : 'Permulaan Mushaf'
      : `Juzuk ${juzuk} · Surah ${surah.name}`,
    W / 2,
    858
  );

  // Progress bar
  const barX = 180;
  const barW = W - 360;
  const barY = 930;
  const barH = 22;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  drawRoundedRect(ctx, barX, barY, barW, barH, 11);
  ctx.fill();

  if (pct > 0) {
    const fillW = Math.max(barH, (barW * pct) / 100);
    const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    barGrad.addColorStop(0, '#D4AE5E');
    barGrad.addColorStop(1, '#F1D48F');
    ctx.fillStyle = barGrad;
    drawRoundedRect(ctx, barX, barY, fillW, barH, 11);
    ctx.fill();
  }

  ctx.fillStyle = '#F4E6C1';
  ctx.font = '600 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${pct}%`, W / 2, 1008);

  // Streak Pill
  const pillText =
    lang === 'en'
      ? `Consistency Streak: ${streakDays} ${streakDays === 1 ? 'day' : 'days'}`
      : `Istiqamah: ${streakDays} hari berturut-turut`;
  ctx.fillStyle = 'rgba(212, 174, 94, 0.16)';
  drawRoundedRect(ctx, W / 2 - 260, 1054, 520, 68, 34);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 174, 94, 0.42)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#F4E6C1';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(pillText, W / 2, 1098);

  // Footer date
  ctx.fillStyle = 'rgba(214, 228, 221, 0.62)';
  ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(dateText, W / 2, 1272);

  return canvas;
}

export async function shareOrDownloadMilestoneCard(
  canvas: HTMLCanvasElement,
  filename: string,
  title: string
): Promise<'shared' | 'downloaded'> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) throw new Error('Failed to render PNG image.');

  const file = new File([blob], filename, { type: 'image/png' });
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ title, files: [file] });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
      // Fall through to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'downloaded';
}
