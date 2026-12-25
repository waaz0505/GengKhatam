import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Settings, Users } from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../i18n/translations';
import {
  computeLiquidDragTarget,
  computeLiquidScale,
  resolveTabIndexFromClientX,
} from '../lib/liquidNavPhysics';
import type { TabId } from '../types';
import { RubElHizbIcon } from './IslamicIcons';

interface BottomNavProps {
  lang: Lang;
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  inactiveCount?: number;
}

const TAB_ORDER: TabId[] = ['khatam', 'geng', 'tadarus', 'settings'];

export default function BottomNav({
  lang,
  activeTab,
  onChange,
  inactiveCount = 0,
}: BottomNavProps) {
  const t = TRANSLATIONS[lang].nav;
  const activeIndex = Math.max(0, TAB_ORDER.indexOf(activeTab));

  const trackRef = useRef<HTMLDivElement | null>(null);
  const lensRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const [engaged, setEngaged] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number>(activeIndex);

  const animRef = useRef({
    currentX: 0,
    targetX: 0,
    velocityX: 0,
    lift: 0,
    targetLift: 0,
    slotWidth: 0,
    initialized: false,
    rafId: 0 as number,
  });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    hasMoved: boolean;
    holdTimer: number | null;
    trackLeft: number;
    trackWidth: number;
    engaged: boolean;
    previewIndex: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    hasMoved: false,
    holdTimer: null,
    trackLeft: 0,
    trackWidth: 0,
    engaged: false,
    previewIndex: activeIndex,
  });

  const applyTransform = useCallback((x: number, scaleX: number, scaleY: number) => {
    const transform = `translate3d(${x.toFixed(2)}px, 0, 0) scaleX(${scaleX.toFixed(4)}) scaleY(${scaleY.toFixed(4)})`;
    if (lensRef.current) lensRef.current.style.transform = transform;
    if (sheenRef.current) sheenRef.current.style.transform = transform;
  }, []);

  const startLoop = useCallback(() => {
    if (animRef.current.rafId) return;

    const tick = () => {
      const a = animRef.current;
      const dx = a.targetX - a.currentX;
      const isDragging = dragRef.current.engaged;

      // Snappy lerp while dragging, smooth damped spring on release
      if (isDragging) {
        const prevX = a.currentX;
        a.currentX += dx * 0.34;
        a.velocityX = a.currentX - prevX;
      } else {
        a.velocityX = a.velocityX * 0.72 + dx * 0.24;
        a.currentX += a.velocityX;
      }

      const dLift = a.targetLift - a.lift;
      a.lift += dLift * (a.targetLift > a.lift ? 0.28 : 0.2);

      const { scaleX, scaleY } = computeLiquidScale(a.lift, a.velocityX);
      applyTransform(a.currentX, scaleX, scaleY);

      const settled =
        !isDragging &&
        Math.abs(a.targetX - a.currentX) < 0.15 &&
        Math.abs(a.velocityX) < 0.12 &&
        Math.abs(a.targetLift - a.lift) < 0.01;

      if (settled) {
        a.currentX = a.targetX;
        a.velocityX = 0;
        a.lift = a.targetLift;
        applyTransform(a.currentX, 1, 1);
        a.rafId = 0;
        return;
      }

      a.rafId = window.requestAnimationFrame(tick);
    };

    animRef.current.rafId = window.requestAnimationFrame(tick);
  }, [applyTransform]);

  const clearHoldTimer = useCallback(() => {
    if (dragRef.current.holdTimer !== null) {
      window.clearTimeout(dragRef.current.holdTimer);
      dragRef.current.holdTimer = null;
    }
  }, []);

  const triggerHaptic = useCallback(() => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(6);
      }
    } catch {
      // Ignore unsupported haptic environments
    }
  }, []);

  // Measure track width and keep resting pill synced on resize
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const syncGeometry = () => {
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return;
      const slotWidth = rect.width / TAB_ORDER.length;
      const a = animRef.current;
      a.slotWidth = slotWidth;
      a.targetX = activeIndex * slotWidth;
      if (!a.initialized) {
        a.initialized = true;
        a.currentX = a.targetX;
        applyTransform(a.currentX, 1, 1);
      } else if (!dragRef.current.active) {
        startLoop();
      }
    };

    syncGeometry();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncGeometry);
      ro.observe(track);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', syncGeometry);
    return () => window.removeEventListener('resize', syncGeometry);
  }, [activeIndex, applyTransform, startLoop]);

  // Sync when activeTab changes externally
  useEffect(() => {
    if (dragRef.current.active) return;
    setPreviewIndex(activeIndex);
    dragRef.current.previewIndex = activeIndex;
    const a = animRef.current;
    if (a.slotWidth > 0) {
      a.targetX = activeIndex * a.slotWidth;
      a.targetLift = 0;
      startLoop();
    }
  }, [activeIndex, startLoop]);

  // Cleanup animation frame and hold timer on unmount
  useEffect(() => {
    return () => {
      clearHoldTimer();
      if (animRef.current.rafId) {
        window.cancelAnimationFrame(animRef.current.rafId);
        animRef.current.rafId = 0;
      }
    };
  }, [clearHoldTimer]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;

    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;

    const slotWidth = rect.width / TAB_ORDER.length;
    animRef.current.slotWidth = slotWidth;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors
    }

    clearHoldTimer();
    dragRef.current.active = true;
    dragRef.current.pointerId = e.pointerId;
    dragRef.current.startX = e.clientX;
    dragRef.current.hasMoved = false;
    dragRef.current.trackLeft = rect.left;
    dragRef.current.trackWidth = rect.width;
    dragRef.current.engaged = false;

    const pressedIndex = resolveTabIndexFromClientX(
      e.clientX,
      rect.left,
      rect.width,
      TAB_ORDER.length
    );

    // Engage magnified glass droplet after a short press-and-hold
    dragRef.current.holdTimer = window.setTimeout(() => {
      if (!dragRef.current.active) return;
      dragRef.current.engaged = true;
      dragRef.current.previewIndex = pressedIndex;
      setEngaged(true);
      setPreviewIndex(pressedIndex);
      animRef.current.targetX = pressedIndex * slotWidth;
      animRef.current.targetLift = 1;
      triggerHaptic();
      startLoop();
    }, 110);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;

    const delta = Math.abs(e.clientX - d.startX);
    if (!d.engaged && delta > 6) {
      clearHoldTimer();
      d.engaged = true;
      d.hasMoved = true;
      setEngaged(true);
      animRef.current.targetLift = 1;
    }

    if (!d.engaged) return;

    d.hasMoved = true;
    const { x, previewIndex: nextIdx } = computeLiquidDragTarget({
      clientX: e.clientX,
      trackLeft: d.trackLeft,
      trackWidth: d.trackWidth,
      tabCount: TAB_ORDER.length,
    });

    animRef.current.targetX = x;
    if (nextIdx !== d.previewIndex) {
      d.previewIndex = nextIdx;
      setPreviewIndex(nextIdx);
      triggerHaptic();
    }
    startLoop();
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d.active || (d.pointerId !== null && d.pointerId !== e.pointerId)) return;

    clearHoldTimer();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    const slotWidth = animRef.current.slotWidth || d.trackWidth / TAB_ORDER.length;
    const finalIndex = cancelled
      ? activeIndex
      : d.hasMoved
        ? d.previewIndex
        : resolveTabIndexFromClientX(e.clientX, d.trackLeft, d.trackWidth, TAB_ORDER.length);

    d.active = false;
    d.pointerId = null;
    d.engaged = false;
    d.hasMoved = false;
    d.previewIndex = finalIndex;

    setEngaged(false);
    setPreviewIndex(finalIndex);

    animRef.current.targetLift = 0;
    animRef.current.targetX = finalIndex * slotWidth;
    startLoop();

    if (!cancelled && TAB_ORDER[finalIndex] !== activeTab) {
      onChange(TAB_ORDER[finalIndex]);
    }
  };

  const visualIndex = engaged ? previewIndex : activeIndex;

  const items: { id: TabId; label: string; renderIcon: (active: boolean) => React.ReactNode }[] = [
    {
      id: 'khatam',
      label: t.khatam,
      renderIcon: (active) => (
        <BookOpen className="w-[20px] h-[20px]" strokeWidth={active ? 2.25 : 1.75} />
      ),
    },
    {
      id: 'geng',
      label: t.geng,
      renderIcon: (active) => (
        <Users className="w-[20px] h-[20px]" strokeWidth={active ? 2.25 : 1.75} />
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
        <Settings className="w-[20px] h-[20px]" strokeWidth={active ? 2.25 : 1.75} />
      ),
    },
  ];

  return (
    <nav
      aria-label={lang === 'en' ? 'Primary navigation' : 'Navigasi utama'}
      className="absolute bottom-0 left-0 right-0 z-30 flex justify-center pointer-events-none px-4"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 12px)' }}
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e, false)}
        onPointerCancel={(e) => finishDrag(e, true)}
        className="w-full max-w-[392px] h-[64px] p-[5px] rounded-full relative overflow-visible pointer-events-auto liquid-glass-dock"
      >
        {/* Layer 1: Frosted Liquid Glass Capsule Surface */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full liquid-glass-surface pointer-events-none"
        />

        {/* Layer 2: Sliding Liquid Glass Lens / Magnified Droplet (stays behind icons) */}
        <div
          ref={lensRef}
          aria-hidden="true"
          className={`absolute top-[5px] bottom-[5px] left-[5px] rounded-full pointer-events-none will-change-transform z-[5] liquid-glass-lens ${
            engaged ? 'liquid-glass-lens--active' : ''
          }`}
          style={{
            width: 'calc((100% - 10px) / 4)',
            transformOrigin: 'center center',
          }}
        />

        {/* Layer 3: Interactive Icons & Labels (always razor-sharp above lens) */}
        <div ref={trackRef} role="tablist" className="relative z-20 grid grid-cols-4 h-full">
          {items.map((item, idx) => {
            const active = idx === visualIndex;
            const isSelected = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-current={isSelected ? 'page' : undefined}
                onClick={(e) => {
                  // Pointer taps are handled cleanly in finishDrag; keep keyboard activation working
                  if (e.detail === 0) onChange(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 h-full rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors duration-150 ${
                  active
                    ? engaged
                      ? 'text-[var(--nav-active-engaged)]'
                      : 'text-[var(--nav-active)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span
                  className={`relative transition-transform duration-150 ${
                    active && engaged ? 'scale-110' : active ? 'scale-[1.03]' : 'scale-100'
                  }`}
                >
                  {item.renderIcon(active)}
                  {item.id === 'geng' && inactiveCount > 0 && (
                    <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-[var(--gold)] ring-2 ring-[var(--bg-surface)]" />
                  )}
                </span>
                <span
                  className={`text-[10.5px] leading-none tracking-tight ${
                    active ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Layer 4: Thin Perimeter Specular Rim (no blur over icons) */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className={`absolute top-[5px] bottom-[5px] left-[5px] rounded-full pointer-events-none will-change-transform liquid-glass-sheen z-30 transition-opacity duration-150 ${
            engaged ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            width: 'calc((100% - 10px) / 4)',
            transformOrigin: 'center center',
          }}
        />
      </div>
    </nav>
  );
}
