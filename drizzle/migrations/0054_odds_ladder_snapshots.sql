CREATE TABLE public.racing_odds_ladder_captures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  race_date date NOT NULL,
  venue text NOT NULL,
  race_number integer NOT NULL,
  offset_minutes integer NOT NULL,
  post_time timestamptz NOT NULL,
  captured_at timestamptz NOT NULL DEFAULT now(),
  hkjc_win_last_update text,
  hkjc_pla_last_update text,
  win_pool_total numeric,
  pla_pool_total numeric,
  win_sell_status text,
  pla_sell_status text,
  runner_count integer NOT NULL,
  raw_odds jsonb NOT NULL,
  raw_pools jsonb NOT NULL,
  raw_sha256 text NOT NULL,
  UNIQUE (race_date, venue, race_number, offset_minutes)
);
CREATE TABLE public.racing_odds_ladder_runners (
  capture_id uuid NOT NULL REFERENCES public.racing_odds_ladder_captures(id),
  race_date date NOT NULL,
  venue text NOT NULL,
  race_number integer NOT NULL,
  offset_minutes integer NOT NULL,
  horse_number integer NOT NULL,
  win_odds numeric,
  pla_odds numeric,
  captured_at timestamptz NOT NULL,
  PRIMARY KEY (capture_id, horse_number)
);
CREATE INDEX racing_odds_ladder_runners_race_idx ON public.racing_odds_ladder_runners (race_date, venue, race_number, offset_minutes);
ALTER TABLE public.racing_odds_ladder_captures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.racing_odds_ladder_runners ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.racing_odds_ladder_captures, public.racing_odds_ladder_runners FROM anon, authenticated;
CREATE OR REPLACE FUNCTION public.odds_ladder_append_only() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN RAISE EXCEPTION 'odds ladder rows are append-only'; END $$;
CREATE TRIGGER odds_ladder_captures_immutable BEFORE UPDATE OR DELETE ON public.racing_odds_ladder_captures FOR EACH ROW EXECUTE FUNCTION public.odds_ladder_append_only();
CREATE TRIGGER odds_ladder_runners_immutable BEFORE UPDATE OR DELETE ON public.racing_odds_ladder_runners FOR EACH ROW EXECUTE FUNCTION public.odds_ladder_append_only();
COMMENT ON TABLE public.racing_odds_ladder_captures IS 'Research-only pre-race odds ladder (T-30..T-1). Never a T-90 frozen input or model feature.';