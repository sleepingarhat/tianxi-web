CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  avatar_id smallint NOT NULL CHECK (avatar_id BETWEEN 1 AND 12),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT UPDATE (display_name, avatar_id) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are public" ON public.profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Members update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.default_display_name(email text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT coalesce(nullif(left(initcap(regexp_replace(split_part(coalesce(email,''),'@',1),'[^A-Za-z0-9._-]','','g')),20),''),'會員')
$$;

CREATE OR REPLACE FUNCTION public.profiles_before_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.user_id := OLD.user_id;
  NEW.display_name := btrim(regexp_replace(NEW.display_name, '[[:cntrl:]]', '', 'g'));
  IF char_length(NEW.display_name) < 1 OR char_length(NEW.display_name) > 20 OR position('@' IN NEW.display_name) > 0 THEN
    RAISE EXCEPTION 'DISPLAY_NAME_INVALID';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER profiles_before_update BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.profiles_before_update();

CREATE OR REPLACE FUNCTION public.handle_new_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(user_id, display_name, avatar_id)
  VALUES (NEW.id, public.default_display_name(NEW.email), 1 + floor(random()*12)::int)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_profile() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_profile();

INSERT INTO public.profiles(user_id, display_name, avatar_id)
SELECT id, public.default_display_name(email), 1 + floor(random()*12)::int FROM auth.users
ON CONFLICT (user_id) DO NOTHING;