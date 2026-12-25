import { getSupabaseClient } from './supabaseClient';
import type {
  AuthResult,
  RoomState,
  SolatChecklistMap,
  StoredSession,
  TadarusAction,
} from '../types';

const SESSION_KEY = 'gk_session_v1';

// -----------------------------------------------------------------------------
// Session Persistence (hanya token sesi opaque, TIADA PIN / kata laluan disimpan)
// -----------------------------------------------------------------------------

export function loadStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession & { mode?: string }>;
    // Abaikan sebarang sesi lama mod percubaan jika wujud
    if (parsed.mode === 'demo' || parsed.sessionToken === 'demo-local-token') {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    if (!parsed.sessionToken || !parsed.roomCode) return null;
    return {
      sessionToken: parsed.sessionToken,
      roomCode: parsed.roomCode,
    };
  } catch {
    return null;
  }
}

export function saveStoredSession(session: StoredSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

// -----------------------------------------------------------------------------
// Error Normalization
// -----------------------------------------------------------------------------

function formatRpcError(err: unknown): Error {
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = String((err as { message: unknown }).message);
    if (msg.includes('Failed to fetch')) {
      return new Error('Tiada sambungan internet atau pelayan Supabase tidak dapat dicapai.');
    }
    return new Error(msg);
  }
  return new Error('Ralat tidak dijangka berlaku. Sila cuba semula.');
}

// -----------------------------------------------------------------------------
// Live Production Supabase RPC Client
// -----------------------------------------------------------------------------

export async function createRoom(params: {
  roomName: string;
  roomCode: string;
  roomSecret: string;
  ramadhanDays: number;
  startDate: string;
  creatorName: string;
  creatorPin: string;
}): Promise<AuthResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_create_room', {
    p_room_name: params.roomName,
    p_room_code: params.roomCode,
    p_room_secret: params.roomSecret,
    p_ramadhan_days: params.ramadhanDays,
    p_start_date: params.startDate,
    p_creator_name: params.creatorName,
    p_creator_pin: params.creatorPin,
  });
  if (error) throw formatRpcError(error);
  return data as AuthResult;
}

export async function joinRoom(params: {
  roomCode: string;
  roomSecret: string;
  displayName: string;
  pin: string;
}): Promise<AuthResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_join_room', {
    p_room_code: params.roomCode,
    p_room_secret: params.roomSecret,
    p_display_name: params.displayName,
    p_pin: params.pin,
  });
  if (error) throw formatRpcError(error);
  return data as AuthResult;
}

export async function loginMember(params: {
  roomCode: string;
  displayName: string;
  pin: string;
}): Promise<AuthResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_login_member', {
    p_room_code: params.roomCode,
    p_display_name: params.displayName,
    p_pin: params.pin,
  });
  if (error) throw formatRpcError(error);
  return data as AuthResult;
}

export async function fetchRoomState(session: StoredSession): Promise<RoomState> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_get_room_state', {
    p_session_token: session.sessionToken,
  });
  if (error) throw formatRpcError(error);
  const raw = data as Partial<RoomState>;
  return {
    ...(raw as RoomState),
    room: {
      ...(raw.room as RoomState['room']),
      is_locked: Boolean(raw.room?.is_locked),
    },
    my_logged_dates: Array.isArray(raw.my_logged_dates) ? raw.my_logged_dates : [],
  };
}

export async function updateMyProgress(
  session: StoredSession,
  payload: {
    currentPage: number;
    targetKhatam: number;
    solatChecklist: SolatChecklistMap;
    bookmarkNote: string;
    isUdzur: boolean;
    udzurDays: number;
  }
): Promise<RoomState> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_update_progress', {
    p_session_token: session.sessionToken,
    p_current_page: payload.currentPage,
    p_target_khatam: payload.targetKhatam,
    p_solat_checklist: payload.solatChecklist,
    p_bookmark_note: payload.bookmarkNote,
    p_is_udzur: payload.isUdzur,
    p_udzur_days: payload.udzurDays,
  });
  if (error) throw formatRpcError(error);
  const raw = data as Partial<RoomState>;
  return {
    ...(raw as RoomState),
    room: {
      ...(raw.room as RoomState['room']),
      is_locked: Boolean(raw.room?.is_locked),
    },
    my_logged_dates: Array.isArray(raw.my_logged_dates) ? raw.my_logged_dates : [],
  };
}

export async function performTadarusAction(
  session: StoredSession,
  juzukNumber: number,
  action: TadarusAction
): Promise<RoomState> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_tadarus_action', {
    p_session_token: session.sessionToken,
    p_juzuk_number: juzukNumber,
    p_action: action,
  });
  if (error) throw formatRpcError(error);
  const raw = data as Partial<RoomState>;
  return {
    ...(raw as RoomState),
    room: {
      ...(raw.room as RoomState['room']),
      is_locked: Boolean(raw.room?.is_locked),
    },
    my_logged_dates: Array.isArray(raw.my_logged_dates) ? raw.my_logged_dates : [],
  };
}

export async function startNewTadarusRound(session: StoredSession): Promise<RoomState> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_new_tadarus_round', {
    p_session_token: session.sessionToken,
  });
  if (error) throw formatRpcError(error);
  const raw = data as Partial<RoomState>;
  return {
    ...(raw as RoomState),
    room: {
      ...(raw.room as RoomState['room']),
      is_locked: Boolean(raw.room?.is_locked),
    },
    my_logged_dates: Array.isArray(raw.my_logged_dates) ? raw.my_logged_dates : [],
  };
}

export async function updateRoomSettings(
  session: StoredSession,
  params: { roomName: string; ramadhanDays: number; startDate: string }
): Promise<RoomState> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_update_room_settings', {
    p_session_token: session.sessionToken,
    p_room_name: params.roomName,
    p_ramadhan_days: params.ramadhanDays,
    p_start_date: params.startDate,
  });
  if (error) throw formatRpcError(error);
  const raw = data as Partial<RoomState>;
  return {
    ...(raw as RoomState),
    room: {
      ...(raw.room as RoomState['room']),
      is_locked: Boolean(raw.room?.is_locked),
    },
    my_logged_dates: Array.isArray(raw.my_logged_dates) ? raw.my_logged_dates : [],
  };
}

export async function toggleRoomLock(
  session: StoredSession,
  isLocked: boolean
): Promise<RoomState> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_toggle_room_lock', {
    p_session_token: session.sessionToken,
    p_is_locked: isLocked,
  });
  if (error) throw formatRpcError(error);
  const raw = data as Partial<RoomState>;
  return {
    ...(raw as RoomState),
    room: {
      ...(raw.room as RoomState['room']),
      is_locked: Boolean(raw.room?.is_locked),
    },
    my_logged_dates: Array.isArray(raw.my_logged_dates) ? raw.my_logged_dates : [],
  };
}

export async function rotateRoomSecret(
  session: StoredSession,
  newSecret: string
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('gk_rotate_room_secret', {
    p_session_token: session.sessionToken,
    p_new_secret: newSecret,
  });
  if (error) throw formatRpcError(error);
}

export async function removeMember(
  session: StoredSession,
  targetMemberId: string
): Promise<RoomState> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('gk_remove_member', {
    p_session_token: session.sessionToken,
    p_target_member_id: targetMemberId,
  });
  if (error) throw formatRpcError(error);
  const raw = data as Partial<RoomState>;
  return {
    ...(raw as RoomState),
    room: {
      ...(raw.room as RoomState['room']),
      is_locked: Boolean(raw.room?.is_locked),
    },
    my_logged_dates: Array.isArray(raw.my_logged_dates) ? raw.my_logged_dates : [],
  };
}

export async function logoutSession(session: StoredSession): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    await supabase.rpc('gk_logout', { p_session_token: session.sessionToken });
  } catch {
    // Tetap bersihkan sesi tempatan walaupun rangkaian terputus
  }
  clearStoredSession();
}

export async function logoutAllSessions(session: StoredSession): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('gk_logout_all', {
    p_session_token: session.sessionToken,
  });
  if (error) throw formatRpcError(error);
  clearStoredSession();
}
