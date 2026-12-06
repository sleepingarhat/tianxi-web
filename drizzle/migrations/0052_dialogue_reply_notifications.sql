ALTER TABLE public.watch_notifications DROP CONSTRAINT IF EXISTS watch_notifications_event_type_check;
ALTER TABLE public.watch_notifications ADD CONSTRAINT watch_notifications_event_type_check
  CHECK (event_type = ANY (ARRAY['entry','trackwork','trial','injury','raceday','lock_complete','top4_lock','daily_pnl','dialogue_reply']));
ALTER TABLE public.watch_notifications ADD COLUMN IF NOT EXISTS email_sent_at timestamptz;
ALTER TABLE public.notification_prefs ADD COLUMN IF NOT EXISTS dialogue_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE public.notification_prefs ADD COLUMN IF NOT EXISTS email_enabled boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.developer_dialogue_notify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  root_author uuid;
  parent_author uuid;
  snippet text := left(regexp_replace(NEW.body, '\s+', ' ', 'g'), 80);
  title text;
BEGIN
  IF NEW.parent_id IS NULL THEN
    title := '與開發者對話：' || NEW.author_label || ' 發咗新帖';
  ELSE
    title := '與開發者對話：' || NEW.author_label || ' 回覆咗';
    SELECT author_id INTO root_author FROM public.developer_dialogue WHERE id = NEW.root_id;
    SELECT author_id INTO parent_author FROM public.developer_dialogue WHERE id = NEW.parent_id;
  END IF;
  INSERT INTO public.watch_notifications(user_id, event_key, event_type, title, payload)
  SELECT r.uid, 'dialogue:' || NEW.id, 'dialogue_reply', title,
    jsonb_build_object('postId', NEW.id, 'rootId', NEW.root_id, 'author', NEW.author_label, 'snippet', snippet, 'url', '/dialogue/' || NEW.root_id)
  FROM (
    SELECT root_author AS uid UNION SELECT parent_author
    UNION SELECT user_id FROM public.user_roles WHERE role = 'admin'
  ) r
  WHERE r.uid IS NOT NULL AND r.uid <> NEW.author_id
  ON CONFLICT (user_id, event_key) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.developer_dialogue_notify() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER developer_dialogue_notify AFTER INSERT ON public.developer_dialogue
  FOR EACH ROW EXECUTE FUNCTION public.developer_dialogue_notify();