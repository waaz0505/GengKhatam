import { BookOpen, Grid3X3, Settings, Users } from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../i18n/translations';
import type { TabId } from '../types';

interface BottomNavProps {
  lang: Lang;
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  inactiveCount?: number;
}

export default function BottomNav({
  lang,
  activeTab,
  onChange,
  inactiveCount = 0,
}: BottomNavProps) {
  const t = TRANSLATIONS[lang].nav;
  const items: { id: TabId; label: string; icon: typeof BookOpen }[] = [
    { id: 'khatam', label: t.khatam, icon: BookOpen },
    { id: 'geng', label: t.geng, icon: Users },
    { id: 'tadarus', label: t.tadarus, icon: Grid3X3 },
    { id: 'settings', label: t.settings, icon: Settings },
  ];

  return (
    <nav
      aria-label={lang === 'en' ? 'Primary navigation' : 'Navigasi utama'}
      className="fixed bottom-0 left-0 right-0 z-30 flex justify-center pointer-events-none px-3 safe-bottom"
    >
      <div className="w-full max-w-[416px] mb-3 rounded-[28px] glass-nav-pill pointer-events-auto p-1.5">
        <div className="grid grid-cols-4 gap-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onChange(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[52px] rounded-[22px] touch-manipulation transition-all ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="relative">
                  <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.25 : 1.75} />
                  {item.id === 'geng' && inactiveCount > 0 && (
                    <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-[var(--gold)] ring-2 ring-[var(--bg-card)]" />
                  )}
                </span>
                <span className={`text-[11px] leading-none ${active ? 'font-semibold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
