import { BookOpen, Settings, Users } from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../i18n/translations';
import type { TabId } from '../types';
import { RubElHizbIcon } from './IslamicIcons';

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

  const items: { id: TabId; label: string; renderIcon: (active: boolean) => React.ReactNode }[] = [
    {
      id: 'khatam',
      label: t.khatam,
      renderIcon: (active) => (
        <BookOpen className="w-[20px] h-[20px]" strokeWidth={active ? 2.25 : 1.7} />
      ),
    },
    {
      id: 'geng',
      label: t.geng,
      renderIcon: (active) => (
        <Users className="w-[20px] h-[20px]" strokeWidth={active ? 2.25 : 1.7} />
      ),
    },
    {
      id: 'tadarus',
      label: t.tadarus,
      renderIcon: () => <RubElHizbIcon className="w-[20px] h-[20px]" />,
    },
    {
      id: 'settings',
      label: t.settings,
      renderIcon: (active) => (
        <Settings className="w-[20px] h-[20px]" strokeWidth={active ? 2.25 : 1.7} />
      ),
    },
  ];

  return (
    <nav
      aria-label={lang === 'en' ? 'Primary navigation' : 'Navigasi utama'}
      className="fixed bottom-0 left-0 right-0 z-30 flex justify-center pointer-events-none px-4 safe-bottom"
    >
      <div className="w-full max-w-[408px] mb-3 rounded-[26px] mushaf-nav-pill pointer-events-auto p-1.5">
        <div className="grid grid-cols-4 gap-1">
          {items.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onChange(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[52px] rounded-[20px] touch-manipulation transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="relative">
                  {item.renderIcon(active)}
                  {item.id === 'geng' && inactiveCount > 0 && (
                    <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-[var(--gold)] ring-2 ring-[var(--bg-surface)]" />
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
