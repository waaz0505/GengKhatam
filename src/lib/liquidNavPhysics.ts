export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export interface LiquidDragTarget {
  x: number;
  clampedX: number;
  previewIndex: number;
}

export function computeLiquidDragTarget(params: {
  clientX: number;
  trackLeft: number;
  trackWidth: number;
  tabCount: number;
}): LiquidDragTarget {
  const { clientX, trackLeft, trackWidth, tabCount } = params;
  if (tabCount <= 0 || trackWidth <= 0) {
    return { x: 0, clampedX: 0, previewIndex: 0 };
  }

  const slotWidth = trackWidth / tabCount;
  const maxX = (tabCount - 1) * slotWidth;
  const rawX = clientX - trackLeft - slotWidth / 2;
  const clampedX = clamp(rawX, 0, maxX);

  const maxOverpull = slotWidth * 0.14;
  const factor = 0.22;
  let x = rawX;
  if (rawX < 0) {
    x = Math.max(-maxOverpull, rawX * factor);
  } else if (rawX > maxX) {
    x = Math.min(maxX + maxOverpull, maxX + (rawX - maxX) * factor);
  }

  const previewIndex = clamp(Math.round(clampedX / slotWidth), 0, tabCount - 1);
  return { x, clampedX, previewIndex };
}

export function resolveTabIndexFromClientX(
  clientX: number,
  trackLeft: number,
  trackWidth: number,
  tabCount: number
): number {
  if (tabCount <= 0 || trackWidth <= 0) return 0;
  const slotWidth = trackWidth / tabCount;
  return clamp(Math.floor((clientX - trackLeft) / slotWidth), 0, tabCount - 1);
}

export function computeLiquidScale(
  lift: number,
  velocityX: number
): { scaleX: number; scaleY: number } {
  const safeLift = clamp(lift, 0, 1);
  const stretch = clamp(Math.abs(velocityX) * 0.0045, 0, 0.13) * safeLift;
  return {
    scaleX: 1 + 0.1 * safeLift + stretch,
    scaleY: 1 + 0.22 * safeLift - stretch * 0.42,
  };
}
