import { Bookmark, Clock, Link2, MessageCircle, Share2 } from 'lucide-react';
import {
  TOTAL_MUSHAF_PAGES,
  buildRoomInviteUrl,
  calculateCollectiveKhatam,
  calculatePacing,
  formatRelativeTime,
  generateWhatsAppSummary,
  getJuzukFromPage,
  getSurahFromPage,
  isInactiveOver24h,
  isMemberUdzurToday,
} from '../data/quranData';
import { TRANSLATIONS, type Lang } from '../i18n/translations';
import { detectRuntimeEnvironment } from '../lib/externalLink';
import type { MemberInfo, RoomInfo, TadarusJuzuk } from '../types';
import { MosqueDomeIcon } from './IslamicIcons';

interface GengTabProps {
  lang: Lang;
  room: RoomInfo;
  me: MemberInfo;
  members: MemberInfo[];
  tadarus: TadarusJuzuk[];
  onToast: (message: string) => void;
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'completed':
      return 'bg-[var(--gold-soft)] text-[var(--gold)] border-[var(--gold-border)]';
    case 'ahead':
    case 'on_track':
      return 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25';
    case 'udzur':
      return 'bg-[var(--udzur-soft)] text-[var(--udzur)] border-[var(--udzur)]/25';
    default:
      return 'bg-[var(--gold-soft)] text-[var(--gold)] border-[var(--gold-border)]';
  }
}

export default function GengTab({
  lang,
  room,
  me,
  members,
  tadarus,
  onToast,
}: GengTabProps) {
  const tg = TRANSLATIONS[lang].geng;
  const collective = calculateCollectiveKhatam(members);

  const memberMetrics = members.map((m) => {
    const udzurToday = isMemberUdzurToday(m);
    return {
      member: m,
      pacing: calculatePacing({
        currentPage: m.current_page,
        targetKhatam: m.target_khatam,
        startDate: room.start_date,
        ramadhanDays: room.ramadhan_days,
        isUdzur: udzurToday,
        udzurDays: m.udzur_days,
        udzurStartDate: m.udzur_start_date,
        udzurEndDate: m.udzur_end_date,
        lang,
      }),
      juzuk: getJuzukFromPage(m.current_page),
      surah: getSurahFromPage(m.current_page),
      inactive:
        !udzurToday &&
        m.current_page < TOTAL_MUSHAF_PAGES &&
        isInactiveOver24h(m.last_updated_at),
    };
  });

  const onTrackCount = memberMetrics.filter((x) =>
    ['completed', 'ahead', 'on_track', 'udzur'].includes(x.pacing.status)
  ).length;

  const sortedMetrics = [...memberMetrics].sort((a, b) =>
    a.member.display_name.localeCompare(b.member.display_name)
  );

  const summaryText = generateWhatsAppSummary(room, members, tadarus, new Date(), lang);

  function handleOpenWhatsApp() {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;
    if (detectRuntimeEnvironment().isStandalone) {
      window.location.href = waUrl;
      return;
    }
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  async function handleCopyInvite() {
    const url = buildRoomInviteUrl(room.room_code);
    try {
      await navigator.clipboard.writeText(url);
      onToast(tg.inviteCopiedToast);
    } catch {
      onToast(url);
    }
  }

  function buildNudgeUrl(targetName: string, currentPage: number): string {
    const msg = tg.remindMsg(targetName, currentPage, TOTAL_MUSHAF_PAGES);
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  return (
    <div className="space-y-4">
      {/* Collective Khatam Hero Card */}
      <section className="mushaf-hero rounded-[28px] p-5 text-[var(--hero-text)] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium text-[var(--hero-muted)]">
              {tg.collectiveEyebrow}
            </p>
            <h2 className="font-serif-display text-[30px] leading-tight font-semibold mt-0.5 tabular-nums">
              {tg.collectiveUnit(collective.khatamCount.toFixed(1))}
            </h2>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-white/10 border border-[#DFB868]/35 flex items-center justify-center shrink-0">
            <MosqueDomeIcon className="w-6 h-6 text-[#F4E4BE]" />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[12px] text-[var(--hero-muted)] mb-1.5">
            <span>{tg.collectiveProgressLabel}</span>
            <span className="font-semibold tabular-nums">{collective.nextKhatamProgressPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#DFB868] transition-all duration-300"
              style={{ width: `${collective.nextKhatamProgressPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-white/15 text-center pt-1">
          <div>
            <p className="font-serif-display text-[22px] leading-none font-semibold tabular-nums">
              {collective.totalPages}
            </p>
            <p className="text-[11px] text-[var(--hero-muted)] mt-1">{tg.summaryPages}</p>
          </div>
          <div>
            <p className="font-serif-display text-[22px] leading-none font-semibold tabular-nums">
              {members.length}
            </p>
            <p className="text-[11px] text-[var(--hero-muted)] mt-1">{tg.summaryMembers}</p>
          </div>
          <div>
            <p className="font-serif-display text-[22px] leading-none font-semibold text-[#F4E4BE] tabular-nums">
              {onTrackCount}/{members.length}
            </p>
            <p className="text-[11px] text-[var(--hero-muted)] mt-1">{tg.summaryOnTrack}</p>
          </div>
        </div>
      </section>

      {/* Action Buttons: WhatsApp Summary & 1-Tap Invite Link */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleOpenWhatsApp}
          className="min-h-[48px] px-3 rounded-2xl bg-[var(--accent)] text-white font-semibold text-[13px] flex items-center justify-center gap-1.5 hover:bg-[var(--accent-hover)] active:scale-[0.98] transition touch-manipulation"
        >
          <Share2 className="w-4 h-4 shrink-0" />
          <span className="truncate">{tg.shareWhatsapp}</span>
        </button>
        <button
          type="button"
          onClick={handleCopyInvite}
          className="min-h-[48px] px-3 rounded-2xl mushaf-card text-[var(--text-primary)] font-semibold text-[13px] flex items-center justify-center gap-1.5 hover:bg-[var(--bg-surface-soft)] active:scale-[0.98] transition touch-manipulation"
        >
          <Link2 className="w-4 h-4 text-[var(--gold)] shrink-0" />
          <span className="truncate">{tg.copyInviteBtn}</span>
        </button>
      </div>

      {/* Member Progress List */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-serif-display text-[19px] font-semibold text-[var(--text-primary)]">
            {tg.membersHeading(members.length)}
          </h3>
          <span className="text-[12px] text-[var(--text-muted)]">{tg.sortHint}</span>
        </div>

        <div className="mushaf-card rounded-3xl divide-y divide-[var(--border)] overflow-hidden">
          {sortedMetrics.map(({ member, pacing, juzuk, surah, inactive }) => {
            const isMe = member.id === me.id;
            const initial = member.display_name.trim().charAt(0).toUpperCase() || '?';
            return (
              <article key={member.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-serif-display text-[18px] font-semibold shrink-0 ${
                        isMe
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold-border)]'
                      }`}
                    >
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-[15px] font-semibold text-[var(--text-primary)] truncate">
                          {member.display_name}
                        </h4>
                        {isMe && (
                          <span className="text-[11px] font-semibold text-[var(--accent)]">
                            ({tg.youBadge})
                          </span>
                        )}
                        {member.role === 'admin' && (
                          <span className="text-[11px] text-[var(--text-muted)]">
                            · {tg.adminBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-[var(--text-secondary)] truncate">
                        {member.current_page === 0
                          ? tg.notStarted
                          : tg.memberProgress(juzuk, member.current_page, surah.name)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${getStatusBadgeClass(
                      pacing.status
                    )}`}
                  >
                    {pacing.statusLabel}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-[var(--bg-surface-soft)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pacing.percentComplete}%`,
                        backgroundColor:
                          pacing.status === 'udzur'
                            ? 'var(--udzur)'
                            : pacing.status === 'completed'
                              ? 'var(--gold)'
                              : 'var(--accent)',
                      }}
                    />
                  </div>
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)] tabular-nums w-9 text-right">
                    {pacing.percentComplete}%
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 text-[12px] text-[var(--text-muted)]">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatRelativeTime(member.last_updated_at, lang)}
                  </span>
                  {inactive && !isMe && (() => {
                    const nudgeUrl = buildNudgeUrl(member.display_name, member.current_page);
                    return (
                      <a
                        href={nudgeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (detectRuntimeEnvironment().isStandalone) {
                            e.preventDefault();
                            window.location.href = nudgeUrl;
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--text-primary)] font-semibold text-[11px]"
                      >
                        <MessageCircle className="w-3 h-3 text-[var(--gold)]" />
                        {tg.remindBtn}
                      </a>
                    );
                  })()}
                </div>

                {member.bookmark_note && (
                  <p className="mt-2 text-[12px] text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span className="truncate">{member.bookmark_note}</span>
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
