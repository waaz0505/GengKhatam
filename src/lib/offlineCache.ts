import type { RoomState, SolatChecklistMap, TadarusAction } from '../types';

const CACHE_KEY = 'gk_offline_cache_v1';
const QUEUE_KEY = 'gk_offline_queue_v1';

export interface PendingProgressPayload {
  currentPage: number;
  targetKhatam: number;
  solatChecklist: SolatChecklistMap;
  bookmarkNote: string;
  isUdzur: boolean;
  udzurDays: number;
  udzurStartDate: string | null;
  udzurEndDate: string | null;
  updatedAt: string;
}

export interface PendingTadarusOp {
  roundNumber: number;
  juzukNumber: number;
  action: TadarusAction;
  queuedAt: string;
}

export interface OfflineQueue {
  roomCode: string;
  memberId: string;
  pendingProgress: PendingProgressPayload | null;
  pendingTadarus: PendingTadarusOp[];
}

function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isLikelyNetworkError(err: unknown, onlineHint?: boolean): boolean {
  const isOffline =
    onlineHint !== undefined
      ? !onlineHint
      : typeof navigator !== 'undefined' && navigator.onLine === false;
  if (isOffline) return true;

  let message = '';
  if (typeof err === 'string') {
    message = err;
  } else if (err && typeof err === 'object' && 'message' in err) {
    message = String((err as { message: unknown }).message);
  }
  const lower = message.toLowerCase();

  return (
    lower.includes('failed to fetch') ||
    lower.includes('load failed') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('tiada sambungan internet') ||
    lower.includes('err_internet_disconnected') ||
    lower.includes('fetch failed')
  );
}

export function enqueueTadarusOp(
  existing: PendingTadarusOp[],
  nextOp: PendingTadarusOp
): PendingTadarusOp[] {
  const sameKey = (op: PendingTadarusOp) =>
    op.roundNumber === nextOp.roundNumber && op.juzukNumber === nextOp.juzukNumber;

  const otherOps = existing.filter((op) => !sameKey(op));
  const sameOps = existing.filter(sameKey);

  if (sameOps.length > 0 && sameOps[sameOps.length - 1].action === nextOp.action) {
    return existing;
  }

  let nextSameOps: PendingTadarusOp[];

  if (nextOp.action === 'release') {
    if (sameOps.length > 0 && sameOps[0].action === 'claim') {
      // Offline claim followed by offline release cancels out completely
      nextSameOps = [];
    } else {
      nextSameOps = [nextOp];
    }
  } else if (nextOp.action === 'complete') {
    if (sameOps.length === 1 && sameOps[0].action === 'claim') {
      nextSameOps = [sameOps[0], nextOp];
    } else {
      nextSameOps = [nextOp];
    }
  } else {
    // nextOp.action === 'claim'
    if (sameOps.length === 1 && sameOps[0].action === 'release') {
      nextSameOps = [sameOps[0], nextOp];
    } else {
      nextSameOps = [nextOp];
    }
  }

  return [...otherOps, ...nextSameOps];
}

export function applyOptimisticProgress(
  state: RoomState,
  payload: PendingProgressPayload
): RoomState {
  const prevPage = state.me.current_page;
  const updatedMe = {
    ...state.me,
    current_page: payload.currentPage,
    target_khatam: payload.targetKhatam,
    solat_checklist: payload.solatChecklist,
    bookmark_note: payload.bookmarkNote,
    is_udzur: payload.isUdzur,
    udzur_days: payload.udzurDays,
    udzur_start_date: payload.udzurStartDate,
    udzur_end_date: payload.udzurEndDate,
    last_updated_at: payload.updatedAt,
  };

  const updatedMembers = state.members.map((m) => (m.id === state.me.id ? updatedMe : m));
  const dateObj = new Date(payload.updatedAt);
  const dateKey = Number.isNaN(dateObj.getTime())
    ? getLocalDateKey(new Date())
    : getLocalDateKey(dateObj);

  const nextLoggedDates =
    payload.currentPage > prevPage && !state.my_logged_dates.includes(dateKey)
      ? [...state.my_logged_dates, dateKey]
      : state.my_logged_dates;

  return {
    ...state,
    me: updatedMe,
    members: updatedMembers,
    my_logged_dates: nextLoggedDates,
  };
}

export function applyOptimisticTadarus(state: RoomState, op: PendingTadarusOp): RoomState {
  const nextTadarus = state.tadarus.map((item) => {
    if (item.round_number !== op.roundNumber || item.juzuk_number !== op.juzukNumber) {
      return item;
    }
    if (op.action === 'claim') {
      return {
        ...item,
        status: 'in_progress' as const,
        claimed_by_member_id: state.me.id,
        claimed_by_name: state.me.display_name,
        claimed_at: op.queuedAt,
        completed_at: null,
      };
    }
    if (op.action === 'complete') {
      return {
        ...item,
        status: 'completed' as const,
        completed_at: op.queuedAt,
      };
    }
    return {
      ...item,
      status: 'available' as const,
      claimed_by_member_id: null,
      claimed_by_name: null,
      claimed_at: null,
      completed_at: null,
    };
  });

  return {
    ...state,
    tadarus: nextTadarus,
  };
}

export function applyPendingQueueToState(
  baseState: RoomState,
  queue: OfflineQueue | null
): RoomState {
  if (
    !queue ||
    queue.roomCode !== baseState.room.room_code ||
    queue.memberId !== baseState.me.id
  ) {
    return baseState;
  }

  let nextState = baseState;
  if (queue.pendingProgress) {
    nextState = applyOptimisticProgress(nextState, queue.pendingProgress);
  }
  for (const op of queue.pendingTadarus) {
    nextState = applyOptimisticTadarus(nextState, op);
  }
  return nextState;
}

export function countPendingItems(queue: OfflineQueue | null): number {
  if (!queue) return 0;
  return (queue.pendingProgress ? 1 : 0) + queue.pendingTadarus.length;
}

export function loadCachedRoomState(roomCode: string): RoomState | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RoomState;
    if (!parsed?.room?.room_code || parsed.room.room_code !== roomCode || !parsed.me?.id) {
      return null;
    }
    const normalizeMember = (m: RoomState['me']): RoomState['me'] => ({
      ...m,
      udzur_start_date: m?.udzur_start_date ?? null,
      udzur_end_date: m?.udzur_end_date ?? null,
    });
    return {
      ...parsed,
      room: {
        ...parsed.room,
        is_locked: Boolean(parsed.room.is_locked),
      },
      me: normalizeMember(parsed.me),
      members: Array.isArray(parsed.members) ? parsed.members.map(normalizeMember) : [],
      my_logged_dates: Array.isArray(parsed.my_logged_dates) ? parsed.my_logged_dates : [],
    };
  } catch {
    return null;
  }
}

export function saveCachedRoomState(state: RoomState): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or storage restrictions
  }
}

export function loadOfflineQueue(roomCode: string): OfflineQueue | null {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineQueue>;
    if (!parsed.roomCode || !parsed.memberId || parsed.roomCode !== roomCode) {
      return null;
    }
    return {
      roomCode: parsed.roomCode,
      memberId: parsed.memberId,
      pendingProgress: parsed.pendingProgress ?? null,
      pendingTadarus: Array.isArray(parsed.pendingTadarus) ? parsed.pendingTadarus : [],
    };
  } catch {
    return null;
  }
}

export function saveOfflineQueue(queue: OfflineQueue): void {
  try {
    if (countPendingItems(queue) === 0) {
      localStorage.removeItem(QUEUE_KEY);
      return;
    }
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore quota or storage restrictions
  }
}

export function clearOfflineData(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem(QUEUE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}
