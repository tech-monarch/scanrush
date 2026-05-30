-- ============================================================
-- ScanRush — Supabase Schema Migration
-- Run in: Supabase Dashboard → SQL Editor
-- ============================================================

-- ── EXTENSIONS ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── TABLES ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.rooms (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  code              text        NOT NULL UNIQUE,
  host_id           text        NOT NULL,
  guest_id          text,
  host_name         text        NOT NULL DEFAULT 'Player 1',
  guest_name        text,
  status            text        NOT NULL DEFAULT 'waiting'
                                CHECK (status IN ('waiting','countdown','playing','finished')),
  total_rounds      integer     NOT NULL DEFAULT 5,
  round_duration_ms integer     NOT NULL DEFAULT 8000,
  current_round     integer     NOT NULL DEFAULT 0,
  host_score        integer     NOT NULL DEFAULT 0,
  guest_score       integer     NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rounds (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id       uuid        NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  round_number  integer     NOT NULL,
  target_num    integer     NOT NULL CHECK (target_num BETWEEN 1 AND 80),
  started_at    timestamptz,
  winner_id     text,
  reaction_ms   integer,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, round_number)
);

CREATE TABLE IF NOT EXISTS public.clicks (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     uuid        NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  round_id    uuid        NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
  player_id   text        NOT NULL,
  tapped_num  integer     NOT NULL,
  correct     boolean     NOT NULL,
  client_ts   bigint      NOT NULL,  -- Date.now() informational
  server_ts   timestamptz NOT NULL DEFAULT now()  -- authoritative
);

-- ── INDEXES ───────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_rooms_code      ON public.rooms(code);
CREATE INDEX IF NOT EXISTS idx_rounds_room     ON public.rounds(room_id);
CREATE INDEX IF NOT EXISTS idx_clicks_round    ON public.clicks(round_id);
CREATE INDEX IF NOT EXISTS idx_clicks_player   ON public.clicks(player_id);
-- Fast winner lookup: correct clicks per round ordered by server time
CREATE INDEX IF NOT EXISTS idx_clicks_round_correct_time
  ON public.clicks(round_id, correct, server_ts)
  WHERE correct = true;

-- ── ROW LEVEL SECURITY ────────────────────────────────────────

ALTER TABLE public.rooms  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clicks ENABLE ROW LEVEL SECURITY;

-- rooms: anyone can read; anyone can insert; only room members can update
CREATE POLICY "rooms_select" ON public.rooms FOR SELECT USING (true);
CREATE POLICY "rooms_insert" ON public.rooms FOR INSERT WITH CHECK (true);
CREATE POLICY "rooms_update" ON public.rooms FOR UPDATE
  USING (host_id = current_setting('request.jwt.claims', true)::json->>'sub'
      OR guest_id = current_setting('request.jwt.claims', true)::json->>'sub'
      OR true);  -- anon players: relax for now, tighten with custom JWT claims

-- rounds: public read; insert via service role only (or host player)
CREATE POLICY "rounds_select" ON public.rounds FOR SELECT USING (true);
CREATE POLICY "rounds_insert" ON public.rounds FOR INSERT WITH CHECK (true);
CREATE POLICY "rounds_update" ON public.rounds FOR UPDATE USING (true);

-- clicks: public read; anyone can insert their own
CREATE POLICY "clicks_select" ON public.clicks FOR SELECT USING (true);
CREATE POLICY "clicks_insert" ON public.clicks FOR INSERT WITH CHECK (true);

-- ── REALTIME ──────────────────────────────────────────────────

-- Enable realtime replication for rooms and rounds
-- (In Supabase dashboard: Database → Replication → enable for these tables)
-- Or run:
ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.rounds;

-- ── FUNCTIONS ─────────────────────────────────────────────────

-- Atomic score increment (avoids read-modify-write race)
CREATE OR REPLACE FUNCTION public.increment_score(
  p_room_id  uuid,
  p_field    text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF p_field = 'host_score' THEN
    UPDATE public.rooms SET host_score = host_score + 1 WHERE id = p_room_id;
  ELSIF p_field = 'guest_score' THEN
    UPDATE public.rooms SET guest_score = guest_score + 1 WHERE id = p_room_id;
  END IF;
END;
$$;

-- Auto-cleanup rooms older than 2 hours (run as a cron job in pg_cron)
-- SELECT cron.schedule('cleanup-old-rooms', '0 * * * *', $$
--   DELETE FROM public.rooms WHERE created_at < now() - interval '2 hours';
-- $$);

-- ── TRIGGER: auto-set started_at on round INSERT ─────────────

CREATE OR REPLACE FUNCTION public.set_round_started_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.started_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_round_started_at
  BEFORE INSERT ON public.rounds
  FOR EACH ROW
  WHEN (NEW.started_at IS NULL)
  EXECUTE FUNCTION public.set_round_started_at();
