-- 公開會員身分改用只含公開欄位的投影；profiles 本身只允許本人讀取
CREATE OR REPLACE VIEW public.member_public_profiles
WITH (security_invoker = false)
AS
  SELECT user_id, display_name, avatar_id FROM public.profiles;

REVOKE ALL ON public.member_public_profiles FROM anon, authenticated, service_role;
GRANT SELECT ON public.member_public_profiles TO anon, authenticated;
GRANT ALL ON public.member_public_profiles TO service_role;

DROP POLICY IF EXISTS "Profiles are public" ON public.profiles;

CREATE POLICY "Members read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

REVOKE SELECT ON public.profiles FROM anon;
