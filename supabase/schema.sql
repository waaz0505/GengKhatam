-- =============================================================================
-- GengKhatam — Production Hardened Supabase Postgres Schema
-- =============================================================================
-- Seni bina keselamatan:
-- 1. SEMUA 6 jadual mengaktifkan RLS + REVOKE ALL daripada anon & authenticated.
-- 2. TIADA polisi `USING (true)` — akses terus ke `/rest/v1/<table>` akan gagal.
-- 3. Semua operasi hanya melalui `SECURITY DEFINER` RPC (`gk_*`) yang:
--    - menetapkan `search_path = public, extensions`
--    - menyemak token sesi SHA-256 (tamat tempoh + boleh ditarik balik)
--    - mengesahkan hak milik (ahli hanya boleh ubah rekod sendiri; admin utk tetapan bilik)
--    - menggunakan bcrypt (`gen_salt('bf', 10)`) untuk kod laluan bilik & PIN ahli
--    - melindungi daripada brute-force (5 percubaan salah -> kunci 15 minit)
--    - menyokong Kunci Pendaftaran Bilik (`is_locked`), Tukar Kata Laluan Bilik,
--      Log Keluar Semua Peranti, dan had maksimum 30 ahli per bilik
--    - menggunakan `SELECT ... FOR UPDATE` untuk elak double-claim juzuk tadarus
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Jadual Utama
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text NOT NULL UNIQUE CHECK (room_code ~ '^[A-Z0-9]{4,16}$'),
  room_name text NOT NULL CHECK (char_length(room_name) BETWEEN 2 AND 40),
  room_secret_hash text NOT NULL,
  ramadhan_days integer NOT NULL DEFAULT 30 CHECK (ramadhan_days BETWEEN 1 AND 60),
  start_date date NOT NULL,
  tadarus_round integer NOT NULL DEFAULT 1 CHECK (tadarus_round >= 1),
  is_locked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Sokong naik taraf selamat untuk pangkalan data sedia ada
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS is_locked boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 24),
  pin_hash text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  current_page integer NOT NULL DEFAULT 0 CHECK (current_page BETWEEN 0 AND 604),
  target_khatam integer NOT NULL DEFAULT 1 CHECK (target_khatam BETWEEN 1 AND 5),
  solat_checklist jsonb NOT NULL DEFAULT '{}'::jsonb,
  bookmark_note text NOT NULL DEFAULT '' CHECK (char_length(bookmark_note) <= 120),
  is_udzur boolean NOT NULL DEFAULT false,
  udzur_days integer NOT NULL DEFAULT 0 CHECK (udzur_days BETWEEN 0 AND 15),
  failed_login_attempts integer NOT NULL DEFAULT 0 CHECK (failed_login_attempts >= 0),
  locked_until timestamptz,
  last_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_members_room_lower_name
  ON public.members (room_id, lower(display_name));

CREATE TABLE IF NOT EXISTS public.member_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reading_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  pages_delta integer NOT NULL CHECK (pages_delta BETWEEN -604 AND 604),
  page_after integer NOT NULL CHECK (page_after BETWEEN 0 AND 604),
  logged_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reading_logs_room_created
  ON public.reading_logs (room_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reading_logs_member_date
  ON public.reading_logs (member_id, logged_date DESC);

CREATE TABLE IF NOT EXISTS public.tadarus_juzuk (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  round_number integer NOT NULL CHECK (round_number >= 1),
  juzuk_number integer NOT NULL CHECK (juzuk_number BETWEEN 1 AND 30),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'in_progress', 'completed')),
  claimed_by_member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  claimed_by_name text,
  claimed_at timestamptz,
  completed_at timestamptz,
  UNIQUE (room_id, round_number, juzuk_number)
);

CREATE INDEX IF NOT EXISTS idx_tadarus_room_round
  ON public.tadarus_juzuk (room_id, round_number, juzuk_number);

CREATE TABLE IF NOT EXISTS public.room_auth_attempts (
  room_code text PRIMARY KEY,
  failed_attempts integer NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  locked_until timestamptz
);

-- -----------------------------------------------------------------------------
-- 2. Lockdown Ketat (RLS DENY-ALL, tiada polisi terbuka)
-- -----------------------------------------------------------------------------

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tadarus_juzuk ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_auth_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.rooms FROM anon, authenticated;
REVOKE ALL ON TABLE public.members FROM anon, authenticated;
REVOKE ALL ON TABLE public.member_sessions FROM anon, authenticated;
REVOKE ALL ON TABLE public.reading_logs FROM anon, authenticated;
REVOKE ALL ON TABLE public.tadarus_juzuk FROM anon, authenticated;
REVOKE ALL ON TABLE public.room_auth_attempts FROM anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. Internal Helpers (TIDAK didedahkan kepada anon / authenticated)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public._gk_hash_token(p_token text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT encode(digest(p_token, 'sha256'), 'hex');
$$;

CREATE OR REPLACE FUNCTION public._gk_issue_session(
  p_member_id uuid,
  p_room_id uuid
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_raw_token text;
  v_token_hash text;
BEGIN
  DELETE FROM public.member_sessions
  WHERE member_id = p_member_id
    AND (expires_at <= now() OR revoked_at IS NOT NULL);

  v_raw_token := encode(gen_random_bytes(32), 'hex');
  v_token_hash := public._gk_hash_token(v_raw_token);

  INSERT INTO public.member_sessions (member_id, room_id, token_hash, expires_at)
  VALUES (p_member_id, p_room_id, v_token_hash, now() + interval '45 days');

  RETURN v_raw_token;
END;
$$;

CREATE OR REPLACE FUNCTION public._gk_validate_session(p_session_token text)
RETURNS TABLE (
  member_id uuid,
  room_id uuid,
  role text,
  display_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_hash text;
BEGIN
  IF p_session_token IS NULL OR char_length(p_session_token) < 32 THEN
    RAISE EXCEPTION 'Sesi tidak sah. Sila log masuk semula.';
  END IF;

  v_hash := public._gk_hash_token(p_session_token);

  RETURN QUERY
  SELECT m.id, m.room_id, m.role, m.display_name
  FROM public.member_sessions s
  INNER JOIN public.members m ON m.id = s.member_id
  WHERE s.token_hash = v_hash
    AND s.revoked_at IS NULL
    AND s.expires_at > now()
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sesi telah tamat tempoh. Sila log masuk semula.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public._gk_hash_token(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._gk_issue_session(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._gk_validate_session(text) FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. Public RPCs (`gk_*`)
-- -----------------------------------------------------------------------------

-- 4.1 Buat bilik baru + admin + 30 baris tadarus
CREATE OR REPLACE FUNCTION public.gk_create_room(
  p_room_name text,
  p_room_code text,
  p_room_secret text,
  p_ramadhan_days integer,
  p_start_date date,
  p_creator_name text,
  p_creator_pin text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_code text := upper(regexp_replace(coalesce(p_room_code, ''), '\s+', '', 'g'));
  v_name text := btrim(coalesce(p_room_name, ''));
  v_creator text := btrim(coalesce(p_creator_name, ''));
  v_room_id uuid;
  v_member_id uuid;
  v_token text;
BEGIN
  IF char_length(v_name) < 2 OR char_length(v_name) > 40 THEN
    RAISE EXCEPTION 'Nama bilik mesti antara 2 hingga 40 aksara.';
  END IF;
  IF v_code !~ '^[A-Z0-9]{4,16}$' THEN
    RAISE EXCEPTION 'Kod bilik mesti 4-16 huruf/nombor tanpa ruang.';
  END IF;
  IF char_length(coalesce(p_room_secret, '')) < 4 OR char_length(p_room_secret) > 64 THEN
    RAISE EXCEPTION 'Kata laluan bilik mesti sekurang-kurangnya 4 aksara.';
  END IF;
  IF p_ramadhan_days IS NULL OR p_ramadhan_days < 1 OR p_ramadhan_days > 60 THEN
    RAISE EXCEPTION 'Bilangan hari mesti antara 1 hingga 60.';
  END IF;
  IF p_start_date IS NULL THEN
    RAISE EXCEPTION 'Tarikh mula wajib diisi.';
  END IF;
  IF char_length(v_creator) < 2 OR char_length(v_creator) > 24 THEN
    RAISE EXCEPTION 'Nama ahli mesti antara 2 hingga 24 aksara.';
  END IF;
  IF coalesce(p_creator_pin, '') !~ '^[0-9]{4,6}$' THEN
    RAISE EXCEPTION 'PIN mesti 4 hingga 6 digit nombor.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.rooms WHERE room_code = v_code) THEN
    RAISE EXCEPTION 'Kod bilik ini sudah digunakan. Sila pilih kod lain.';
  END IF;

  INSERT INTO public.rooms (room_code, room_name, room_secret_hash, ramadhan_days, start_date, tadarus_round, is_locked)
  VALUES (v_code, v_name, crypt(p_room_secret, gen_salt('bf', 10)), p_ramadhan_days, p_start_date, 1, false)
  RETURNING id INTO v_room_id;

  INSERT INTO public.members (room_id, display_name, pin_hash, role)
  VALUES (v_room_id, v_creator, crypt(p_creator_pin, gen_salt('bf', 10)), 'admin')
  RETURNING id INTO v_member_id;

  INSERT INTO public.tadarus_juzuk (room_id, round_number, juzuk_number, status)
  SELECT v_room_id, 1, gs, 'available'
  FROM generate_series(1, 30) AS gs;

  v_token := public._gk_issue_session(v_member_id, v_room_id);

  RETURN jsonb_build_object(
    'session_token', v_token,
    'member_id', v_member_id,
    'room_code', v_code
  );
END;
$$;

-- 4.2 Sertai bilik (dilindungi lockout, is_locked & had maksimum 30 ahli)
CREATE OR REPLACE FUNCTION public.gk_join_room(
  p_room_code text,
  p_room_secret text,
  p_display_name text,
  p_pin text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_code text := upper(regexp_replace(coalesce(p_room_code, ''), '\s+', '', 'g'));
  v_name text := btrim(coalesce(p_display_name, ''));
  v_room public.rooms%ROWTYPE;
  v_attempt public.room_auth_attempts%ROWTYPE;
  v_member_id uuid;
  v_token text;
  v_fails integer;
  v_member_count integer;
BEGIN
  IF v_code !~ '^[A-Z0-9]{4,16}$' THEN
    RAISE EXCEPTION 'Format kod bilik tidak sah.';
  END IF;
  IF char_length(v_name) < 2 OR char_length(v_name) > 24 THEN
    RAISE EXCEPTION 'Nama mesti antara 2 hingga 24 aksara.';
  END IF;
  IF coalesce(p_pin, '') !~ '^[0-9]{4,6}$' THEN
    RAISE EXCEPTION 'PIN mesti 4 hingga 6 digit nombor.';
  END IF;

  SELECT * INTO v_attempt
  FROM public.room_auth_attempts
  WHERE room_code = v_code;

  IF FOUND AND v_attempt.locked_until IS NOT NULL AND v_attempt.locked_until > now() THEN
    RAISE EXCEPTION 'Terlalu banyak percubaan gagal. Sila cuba lagi selepas 15 minit.';
  END IF;

  SELECT * INTO v_room
  FROM public.rooms
  WHERE room_code = v_code
  FOR UPDATE;

  IF NOT FOUND OR crypt(coalesce(p_room_secret, ''), v_room.room_secret_hash) <> v_room.room_secret_hash THEN
    INSERT INTO public.room_auth_attempts (room_code, failed_attempts, locked_until)
    VALUES (v_code, 1, NULL)
    ON CONFLICT (room_code) DO UPDATE
      SET failed_attempts = CASE
            WHEN room_auth_attempts.locked_until IS NOT NULL AND room_auth_attempts.locked_until <= now() THEN 1
            ELSE room_auth_attempts.failed_attempts + 1
          END,
          locked_until = CASE
            WHEN (CASE WHEN room_auth_attempts.locked_until IS NOT NULL AND room_auth_attempts.locked_until <= now() THEN 1 ELSE room_auth_attempts.failed_attempts + 1 END) >= 5
              THEN now() + interval '15 minutes'
            ELSE NULL
          END
    RETURNING failed_attempts INTO v_fails;

    IF v_fails >= 5 THEN
      RAISE EXCEPTION 'Terlalu banyak percubaan gagal. Bilik dikunci sementara selama 15 minit.';
    END IF;
    RAISE EXCEPTION 'Kod bilik atau kata laluan tidak tepat.';
  END IF;

  IF v_room.is_locked THEN
    RAISE EXCEPTION 'Pendaftaran bilik ini telah dikunci oleh pentadbir.';
  END IF;

  SELECT count(*) INTO v_member_count
  FROM public.members
  WHERE room_id = v_room.id;

  IF v_member_count >= 30 THEN
    RAISE EXCEPTION 'Bilik ini telah mencapai had maksimum 30 ahli.';
  END IF;

  DELETE FROM public.room_auth_attempts WHERE room_code = v_code;

  IF EXISTS (
    SELECT 1 FROM public.members
    WHERE room_id = v_room.id AND lower(display_name) = lower(v_name)
  ) THEN
    RAISE EXCEPTION 'Nama "%" sudah ada dalam bilik ini. Guna tab Log Masuk jika itu akaun anda.', v_name;
  END IF;

  INSERT INTO public.members (room_id, display_name, pin_hash, role)
  VALUES (v_room.id, v_name, crypt(p_pin, gen_salt('bf', 10)), 'member')
  RETURNING id INTO v_member_id;

  v_token := public._gk_issue_session(v_member_id, v_room.id);

  RETURN jsonb_build_object(
    'session_token', v_token,
    'member_id', v_member_id,
    'room_code', v_code
  );
END;
$$;

-- 4.3 Log masuk ahli sedia ada (lockout per ahli)
CREATE OR REPLACE FUNCTION public.gk_login_member(
  p_room_code text,
  p_display_name text,
  p_pin text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_code text := upper(regexp_replace(coalesce(p_room_code, ''), '\s+', '', 'g'));
  v_name text := btrim(coalesce(p_display_name, ''));
  v_room public.rooms%ROWTYPE;
  v_member public.members%ROWTYPE;
  v_token text;
  v_new_attempts integer;
BEGIN
  IF v_code !~ '^[A-Z0-9]{4,16}$' THEN
    RAISE EXCEPTION 'Format kod bilik tidak sah.';
  END IF;

  SELECT * INTO v_room FROM public.rooms WHERE room_code = v_code;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kod bilik, nama atau PIN tidak tepat.';
  END IF;

  SELECT * INTO v_member
  FROM public.members
  WHERE room_id = v_room.id AND lower(display_name) = lower(v_name)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kod bilik, nama atau PIN tidak tepat.';
  END IF;

  IF v_member.locked_until IS NOT NULL AND v_member.locked_until > now() THEN
    RAISE EXCEPTION 'Akaun dikunci sementara kerana terlalu banyak cubaan PIN salah. Cuba lagi selepas 15 minit.';
  END IF;

  IF crypt(coalesce(p_pin, ''), v_member.pin_hash) <> v_member.pin_hash THEN
    v_new_attempts := CASE
      WHEN v_member.locked_until IS NOT NULL AND v_member.locked_until <= now() THEN 1
      ELSE v_member.failed_login_attempts + 1
    END;

    UPDATE public.members
    SET failed_login_attempts = v_new_attempts,
        locked_until = CASE WHEN v_new_attempts >= 5 THEN now() + interval '15 minutes' ELSE NULL END
    WHERE id = v_member.id;

    IF v_new_attempts >= 5 THEN
      RAISE EXCEPTION 'PIN salah 5 kali. Akaun dikunci selama 15 minit.';
    END IF;
    RAISE EXCEPTION 'Kod bilik, nama atau PIN tidak tepat.';
  END IF;

  UPDATE public.members
  SET failed_login_attempts = 0,
      locked_until = NULL
  WHERE id = v_member.id;

  v_token := public._gk_issue_session(v_member.id, v_room.id);

  RETURN jsonb_build_object(
    'session_token', v_token,
    'member_id', v_member.id,
    'room_code', v_room.room_code
  );
END;
$$;

-- 4.4 Ambil state bilik yang disanitasi (tiada hash, tiada maklumat sulit)
CREATE OR REPLACE FUNCTION public.gk_get_room_state(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_session record;
  v_room public.rooms%ROWTYPE;
  v_me jsonb;
  v_members jsonb;
  v_tadarus jsonb;
  v_logs jsonb;
  v_my_logged_dates jsonb;
BEGIN
  SELECT * INTO v_session FROM public._gk_validate_session(p_session_token);
  SELECT * INTO v_room FROM public.rooms WHERE id = v_session.room_id;

  SELECT jsonb_build_object(
    'id', m.id,
    'display_name', m.display_name,
    'role', m.role,
    'current_page', m.current_page,
    'target_khatam', m.target_khatam,
    'solat_checklist', m.solat_checklist,
    'bookmark_note', m.bookmark_note,
    'is_udzur', m.is_udzur,
    'udzur_days', m.udzur_days,
    'last_updated_at', m.last_updated_at,
    'created_at', m.created_at
  )
  INTO v_me
  FROM public.members m
  WHERE m.id = v_session.member_id;

  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'id', m.id,
      'display_name', m.display_name,
      'role', m.role,
      'current_page', m.current_page,
      'target_khatam', m.target_khatam,
      'solat_checklist', m.solat_checklist,
      'bookmark_note', m.bookmark_note,
      'is_udzur', m.is_udzur,
      'udzur_days', m.udzur_days,
      'last_updated_at', m.last_updated_at,
      'created_at', m.created_at
    ) ORDER BY m.created_at ASC
  ), '[]'::jsonb)
  INTO v_members
  FROM public.members m
  WHERE m.room_id = v_session.room_id;

  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'id', t.id,
      'round_number', t.round_number,
      'juzuk_number', t.juzuk_number,
      'status', t.status,
      'claimed_by_member_id', t.claimed_by_member_id,
      'claimed_by_name', t.claimed_by_name,
      'claimed_at', t.claimed_at,
      'completed_at', t.completed_at
    ) ORDER BY t.juzuk_number ASC
  ), '[]'::jsonb)
  INTO v_tadarus
  FROM public.tadarus_juzuk t
  WHERE t.room_id = v_session.room_id
    AND t.round_number = v_room.tadarus_round;

  SELECT coalesce(jsonb_agg(row_json), '[]'::jsonb)
  INTO v_logs
  FROM (
    SELECT jsonb_build_object(
      'id', l.id,
      'member_id', l.member_id,
      'member_name', m.display_name,
      'pages_delta', l.pages_delta,
      'page_after', l.page_after,
      'logged_date', l.logged_date,
      'created_at', l.created_at
    ) AS row_json
    FROM public.reading_logs l
    INNER JOIN public.members m ON m.id = l.member_id
    WHERE l.room_id = v_session.room_id
    ORDER BY l.created_at DESC
    LIMIT 20
  ) sub;

  SELECT coalesce(jsonb_agg(d_key ORDER BY d_key ASC), '[]'::jsonb)
  INTO v_my_logged_dates
  FROM (
    SELECT DISTINCT to_char(l.logged_date, 'YYYY-MM-DD') AS d_key
    FROM public.reading_logs l
    WHERE l.member_id = v_session.member_id
      AND l.pages_delta > 0
      AND l.logged_date >= (CURRENT_DATE - 90)
  ) dates;

  RETURN jsonb_build_object(
    'room', jsonb_build_object(
      'id', v_room.id,
      'room_code', v_room.room_code,
      'room_name', v_room.room_name,
      'ramadhan_days', v_room.ramadhan_days,
      'start_date', v_room.start_date,
      'tadarus_round', v_room.tadarus_round,
      'is_locked', v_room.is_locked,
      'created_at', v_room.created_at
    ),
    'me', v_me,
    'members', v_members,
    'tadarus', v_tadarus,
    'recent_logs', v_logs,
    'my_logged_dates', v_my_logged_dates
  );
END;
$$;

-- 4.5 Kemas kini progress peribadi (hanya WHERE id = v_session.member_id)
CREATE OR REPLACE FUNCTION public.gk_update_progress(
  p_session_token text,
  p_current_page integer,
  p_target_khatam integer,
  p_solat_checklist jsonb,
  p_bookmark_note text,
  p_is_udzur boolean,
  p_udzur_days integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_session record;
  v_old_page integer;
  v_clamped_page integer := greatest(0, least(604, coalesce(p_current_page, 0)));
  v_clamped_target integer := greatest(1, least(5, coalesce(p_target_khatam, 1)));
  v_clamped_udzur_days integer := greatest(0, least(15, coalesce(p_udzur_days, 0)));
  v_note text := left(btrim(coalesce(p_bookmark_note, '')), 120);
  v_checklist jsonb := coalesce(p_solat_checklist, '{}'::jsonb);
  v_delta integer;
BEGIN
  SELECT * INTO v_session FROM public._gk_validate_session(p_session_token);

  IF jsonb_typeof(v_checklist) <> 'object' OR char_length(v_checklist::text) > 8192 THEN
    RAISE EXCEPTION 'Format checklist solat tidak sah.';
  END IF;

  SELECT current_page INTO v_old_page
  FROM public.members
  WHERE id = v_session.member_id
  FOR UPDATE;

  UPDATE public.members
  SET current_page = v_clamped_page,
      target_khatam = v_clamped_target,
      solat_checklist = v_checklist,
      bookmark_note = v_note,
      is_udzur = coalesce(p_is_udzur, false),
      udzur_days = v_clamped_udzur_days,
      last_updated_at = now()
  WHERE id = v_session.member_id;

  v_delta := v_clamped_page - coalesce(v_old_page, 0);
  IF v_delta <> 0 THEN
    INSERT INTO public.reading_logs (room_id, member_id, pages_delta, page_after, logged_date)
    VALUES (v_session.room_id, v_session.member_id, v_delta, v_clamped_page, CURRENT_DATE);
  END IF;

  RETURN public.gk_get_room_state(p_session_token);
END;
$$;

-- 4.6 Tindakan Tadarus 30 Juzuk (row lock FOR UPDATE elak double-claim)
CREATE OR REPLACE FUNCTION public.gk_tadarus_action(
  p_session_token text,
  p_juzuk_number integer,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_session record;
  v_round integer;
  v_row public.tadarus_juzuk%ROWTYPE;
BEGIN
  SELECT * INTO v_session FROM public._gk_validate_session(p_session_token);

  IF p_juzuk_number IS NULL OR p_juzuk_number < 1 OR p_juzuk_number > 30 THEN
    RAISE EXCEPTION 'Nombor juzuk mesti antara 1 hingga 30.';
  END IF;
  IF p_action NOT IN ('claim', 'complete', 'release') THEN
    RAISE EXCEPTION 'Tindakan tadarus tidak sah.';
  END IF;

  SELECT tadarus_round INTO v_round FROM public.rooms WHERE id = v_session.room_id;

  SELECT * INTO v_row
  FROM public.tadarus_juzuk
  WHERE room_id = v_session.room_id
    AND round_number = v_round
    AND juzuk_number = p_juzuk_number
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rekod juzuk tidak ditemui.';
  END IF;

  IF p_action = 'claim' THEN
    IF v_row.status <> 'available' THEN
      RAISE EXCEPTION 'Juzuk % sudah diambil oleh %.', p_juzuk_number, coalesce(v_row.claimed_by_name, 'ahli lain');
    END IF;
    UPDATE public.tadarus_juzuk
    SET status = 'in_progress',
        claimed_by_member_id = v_session.member_id,
        claimed_by_name = v_session.display_name,
        claimed_at = now(),
        completed_at = NULL
    WHERE id = v_row.id;

  ELSIF p_action = 'complete' THEN
    IF v_row.status = 'available' THEN
      RAISE EXCEPTION 'Sila ambil juzuk ini dahulu sebelum menandakan selesai.';
    END IF;
    IF v_row.claimed_by_member_id <> v_session.member_id AND v_session.role <> 'admin' THEN
      RAISE EXCEPTION 'Hanya pengambil juzuk atau admin boleh menandakan selesai.';
    END IF;
    UPDATE public.tadarus_juzuk
    SET status = 'completed',
        completed_at = now()
    WHERE id = v_row.id;

  ELSIF p_action = 'release' THEN
    IF v_row.status = 'available' THEN
      RETURN public.gk_get_room_state(p_session_token);
    END IF;
    IF v_row.claimed_by_member_id <> v_session.member_id AND v_session.role <> 'admin' THEN
      RAISE EXCEPTION 'Hanya pengambil juzuk atau admin boleh melepaskan juzuk ini.';
    END IF;
    UPDATE public.tadarus_juzuk
    SET status = 'available',
        claimed_by_member_id = NULL,
        claimed_by_name = NULL,
        claimed_at = NULL,
        completed_at = NULL
    WHERE id = v_row.id;
  END IF;

  RETURN public.gk_get_room_state(p_session_token);
END;
$$;

-- 4.7 Mula pusingan tadarus baru
CREATE OR REPLACE FUNCTION public.gk_new_tadarus_round(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_session record;
  v_round integer;
  v_completed_count integer;
  v_new_round integer;
BEGIN
  SELECT * INTO v_session FROM public._gk_validate_session(p_session_token);

  SELECT tadarus_round INTO v_round FROM public.rooms WHERE id = v_session.room_id FOR UPDATE;
  SELECT count(*) INTO v_completed_count
  FROM public.tadarus_juzuk
  WHERE room_id = v_session.room_id
    AND round_number = v_round
    AND status = 'completed';

  IF v_session.role <> 'admin' AND v_completed_count < 30 THEN
    RAISE EXCEPTION 'Hanya admin boleh memulakan pusingan baru sebelum semua 30 juzuk selesai.';
  END IF;

  v_new_round := v_round + 1;

  UPDATE public.rooms
  SET tadarus_round = v_new_round
  WHERE id = v_session.room_id;

  INSERT INTO public.tadarus_juzuk (room_id, round_number, juzuk_number, status)
  SELECT v_session.room_id, v_new_round, gs, 'available'
  FROM generate_series(1, 30) AS gs;

  RETURN public.gk_get_room_state(p_session_token);
END;
$$;

-- 4.8 Kemas kini tetapan bilik (Admin sahaja)
CREATE OR REPLACE FUNCTION public.gk_update_room_settings(
  p_session_token text,
  p_room_name text,
  p_ramadhan_days integer,
  p_start_date date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_session record;
  v_name text := btrim(coalesce(p_room_name, ''));
BEGIN
  SELECT * INTO v_session FROM public._gk_validate_session(p_session_token);
  IF v_session.role <> 'admin' THEN
    RAISE EXCEPTION 'Hanya admin bilik boleh mengubah tetapan bilik.';
  END IF;
  IF char_length(v_name) < 2 OR char_length(v_name) > 40 THEN
    RAISE EXCEPTION 'Nama bilik mesti antara 2 hingga 40 aksara.';
  END IF;
  IF p_ramadhan_days IS NULL OR p_ramadhan_days < 1 OR p_ramadhan_days > 60 THEN
    RAISE EXCEPTION 'Bilangan hari mesti antara 1 hingga 60.';
  END IF;
  IF p_start_date IS NULL THEN
    RAISE EXCEPTION 'Tarikh mula wajib diisi.';
  END IF;

  UPDATE public.rooms
  SET room_name = v_name,
      ramadhan_days = p_ramadhan_days,
      start_date = p_start_date
  WHERE id = v_session.room_id;

  RETURN public.gk_get_room_state(p_session_token);
END;
$$;

-- 4.9 Kunci / buka pendaftaran ahli baru (Admin sahaja)
CREATE OR REPLACE FUNCTION public.gk_toggle_room_lock(
  p_session_token text,
  p_is_locked boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_session record;
BEGIN
  SELECT * INTO v_session FROM public._gk_validate_session(p_session_token);
  IF v_session.role <> 'admin' THEN
    RAISE EXCEPTION 'Hanya pentadbir bilik boleh mengunci atau membuka pendaftaran.';
  END IF;

  UPDATE public.rooms
  SET is_locked = coalesce(p_is_locked, false)
  WHERE id = v_session.room_id;

  RETURN public.gk_get_room_state(p_session_token);
END;
$$;

-- 4.10 Tukar kata laluan bilik (Admin sahaja)
CREATE OR REPLACE FUNCTION public.gk_rotate_room_secret(
  p_session_token text,
  p_new_secret text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_session record;
  v_room_code text;
BEGIN
  SELECT * INTO v_session FROM public._gk_validate_session(p_session_token);
  IF v_session.role <> 'admin' THEN
    RAISE EXCEPTION 'Hanya pentadbir bilik boleh menukar kata laluan bilik.';
  END IF;
  IF char_length(coalesce(p_new_secret, '')) < 4 OR char_length(p_new_secret) > 64 THEN
    RAISE EXCEPTION 'Kata laluan bilik baharu mesti antara 4 hingga 64 aksara.';
  END IF;

  UPDATE public.rooms
  SET room_secret_hash = crypt(p_new_secret, gen_salt('bf', 10))
  WHERE id = v_session.room_id
  RETURNING room_code INTO v_room_code;

  DELETE FROM public.room_auth_attempts WHERE room_code = v_room_code;

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- 4.11 Buang ahli (Admin sahaja, tidak boleh buang diri sendiri)
CREATE OR REPLACE FUNCTION public.gk_remove_member(
  p_session_token text,
  p_target_member_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_session record;
  v_round integer;
BEGIN
  SELECT * INTO v_session FROM public._gk_validate_session(p_session_token);
  IF v_session.role <> 'admin' THEN
    RAISE EXCEPTION 'Hanya admin bilik boleh membuang ahli.';
  END IF;
  IF p_target_member_id = v_session.member_id THEN
    RAISE EXCEPTION 'Admin tidak boleh membuang diri sendiri.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.members
    WHERE id = p_target_member_id AND room_id = v_session.room_id
  ) THEN
    RAISE EXCEPTION 'Ahli tidak ditemui dalam bilik ini.';
  END IF;

  SELECT tadarus_round INTO v_round FROM public.rooms WHERE id = v_session.room_id;

  UPDATE public.member_sessions
  SET revoked_at = now()
  WHERE member_id = p_target_member_id AND room_id = v_session.room_id;

  UPDATE public.tadarus_juzuk
  SET status = 'available',
      claimed_by_member_id = NULL,
      claimed_by_name = NULL,
      claimed_at = NULL
  WHERE room_id = v_session.room_id
    AND round_number = v_round
    AND claimed_by_member_id = p_target_member_id
    AND status = 'in_progress';

  DELETE FROM public.members
  WHERE id = p_target_member_id AND room_id = v_session.room_id;

  RETURN public.gk_get_room_state(p_session_token);
END;
$$;

-- 4.12 Log keluar peranti semasa (tarik balik token sesi)
CREATE OR REPLACE FUNCTION public.gk_logout(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF p_session_token IS NOT NULL AND char_length(p_session_token) >= 32 THEN
    UPDATE public.member_sessions
    SET revoked_at = now()
    WHERE token_hash = public._gk_hash_token(p_session_token);
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- 4.13 Log keluar SEMUA peranti bagi ahli ini
CREATE OR REPLACE FUNCTION public.gk_logout_all(p_session_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_session record;
BEGIN
  SELECT * INTO v_session FROM public._gk_validate_session(p_session_token);

  UPDATE public.member_sessions
  SET revoked_at = now()
  WHERE member_id = v_session.member_id
    AND revoked_at IS NULL;

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- -----------------------------------------------------------------------------
-- 5. Kebenaran Execute — Hanya 13 RPC `gk_*` dibuka kepada `anon` / `authenticated`
-- -----------------------------------------------------------------------------

GRANT EXECUTE ON FUNCTION public.gk_create_room(text, text, text, integer, date, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_join_room(text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_login_member(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_get_room_state(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_update_progress(text, integer, integer, jsonb, text, boolean, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_tadarus_action(text, integer, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_new_tadarus_round(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_update_room_settings(text, text, integer, date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_toggle_room_lock(text, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_rotate_room_secret(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_remove_member(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_logout(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_logout_all(text) TO anon, authenticated;
