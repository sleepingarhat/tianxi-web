REVOKE UPDATE ON public.horse_watchlist FROM PUBLIC,anon,authenticated;
REVOKE UPDATE (user_id,horse_id,horse_name,paused,created_at,activated_at,notify_entry,notify_trial,notify_trackwork,notify_injury,notify_push,notify_telegram) ON public.horse_watchlist FROM PUBLIC,anon,authenticated;
GRANT UPDATE (notify_entry,notify_trial,notify_trackwork,notify_injury,notify_push,notify_telegram) ON public.horse_watchlist TO authenticated;
CREATE POLICY strategies_pro_boundary ON public.user_strategies AS RESTRICTIVE FOR ALL TO authenticated USING (user_id=auth.uid() AND public.is_pro(auth.uid())) WITH CHECK (user_id=auth.uid() AND public.is_pro(auth.uid()));
CREATE POLICY strategy_versions_pro_boundary ON public.user_strategy_versions AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_pro(auth.uid()) AND EXISTS (SELECT 1 FROM public.user_strategies s WHERE s.id=strategy_id AND s.user_id=auth.uid())) WITH CHECK (public.is_pro(auth.uid()) AND EXISTS (SELECT 1 FROM public.user_strategies s WHERE s.id=strategy_id AND s.user_id=auth.uid()));
CREATE FUNCTION public.member_watch_freshness() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ DECLARE f jsonb; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'SIGN_IN_REQUIRED'; END IF;
SELECT feed_freshness INTO f FROM public.watch_job_runs WHERE kind='watch' AND feed_freshness IS NOT NULL ORDER BY started_at DESC LIMIT 1;
RETURN jsonb_build_object('latestTrackworkDate',CASE WHEN f->>'latestTrackworkDate' ~ '^\d{4}-\d{2}-\d{2}$' THEN f->>'latestTrackworkDate' END,'latestTrialDate',CASE WHEN f->>'latestTrialDate' ~ '^\d{4}-\d{2}-\d{2}$' THEN f->>'latestTrialDate' END,'entriesScrapedAt',CASE WHEN f->>'entriesScrapedAt' ~ '^\d{4}-\d{2}-\d{2}' THEN left(f->>'entriesScrapedAt',10) END); END $$;
REVOKE ALL ON FUNCTION public.member_watch_freshness() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.member_watch_freshness() TO authenticated,service_role;
DO $$ BEGIN
IF has_column_privilege('authenticated','public.horse_watchlist','paused','UPDATE') OR has_column_privilege('authenticated','public.horse_watchlist','activated_at','UPDATE') THEN RAISE EXCEPTION 'quota boundary not enforced'; END IF;
IF NOT has_column_privilege('authenticated','public.horse_watchlist','notify_entry','UPDATE') THEN RAISE EXCEPTION 'owner notification preferences lost'; END IF;
IF has_function_privilege('anon','public.member_watch_freshness()','EXECUTE') THEN RAISE EXCEPTION 'anonymous freshness access'; END IF;
END $$;