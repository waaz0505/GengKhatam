export type TabId = 'khatam' | 'geng' | 'tadarus' | 'settings';

export type MemberRole = 'admin' | 'member';

export type SolatKey = 'subuh' | 'zohor' | 'asar' | 'maghrib' | 'isyak';

export type SolatChecklistMap = Record<string, Partial<Record<SolatKey, boolean>>>;

export type TadarusStatus = 'available' | 'in_progress' | 'completed';

export type TadarusAction = 'claim' | 'complete' | 'release';

export type PacingStatus = 'completed' | 'udzur' | 'ahead' | 'on_track' | 'catch_up' | 'behind';

export type PaceStrategy = 'even' | 'weekend';

export type ReadingSpeed = 'slow' | 'medium' | 'fast';

export interface RoomInfo {
  id: string;
  room_code: string;
  room_name: string;
  ramadhan_days: number;
  start_date: string; // YYYY-MM-DD
  tadarus_round: number;
  is_locked: boolean;
  created_at: string;
}

export interface MemberInfo {
  id: string;
  display_name: string;
  role: MemberRole;
  current_page: number; // 0..604
  target_khatam: number; // 1..5
  solat_checklist: SolatChecklistMap;
  bookmark_note: string;
  is_udzur: boolean;
  udzur_days: number; // 0..15
  udzur_start_date: string | null; // YYYY-MM-DD
  udzur_end_date: string | null; // YYYY-MM-DD
  last_updated_at: string;
  created_at: string;
}

export interface TadarusJuzuk {
  id: string;
  round_number: number;
  juzuk_number: number; // 1..30
  status: TadarusStatus;
  claimed_by_member_id: string | null;
  claimed_by_name: string | null;
  claimed_at: string | null;
  completed_at: string | null;
}

export interface ReadingLog {
  id: string;
  member_id: string;
  member_name: string;
  pages_delta: number;
  page_after: number;
  logged_date: string;
  created_at: string;
}

export interface RoomState {
  room: RoomInfo;
  me: MemberInfo;
  members: MemberInfo[];
  tadarus: TadarusJuzuk[];
  recent_logs: ReadingLog[];
  my_logged_dates: string[];
}

export interface StoredSession {
  sessionToken: string;
  roomCode: string;
}

export interface CustomSupabaseConfig {
  url: string;
  anonKey: string;
}

export interface AuthResult {
  session_token: string;
  member_id: string;
  room_code: string;
}
