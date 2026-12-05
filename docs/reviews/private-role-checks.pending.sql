-- Pending independent review; NOT applied. No migration history is rewritten.
BEGIN;
DROP POLICY developer_dialogue_read ON public.developer_dialogue;
CREATE POLICY developer_dialogue_public_read ON public.developer_dialogue
  FOR SELECT TO anon USING (hidden_at IS NULL);
CREATE POLICY developer_dialogue_member_read ON public.developer_dialogue
  FOR SELECT TO authenticated
  USING (hidden_at IS NULL OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT (
    auth.role() = 'service_role'
    OR (auth.uid() IS NOT NULL AND _user_id = auth.uid())
  ) AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND roles && ARRAY['public', 'anon']::name[]
      AND concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\('
  ) THEN
    RAISE EXCEPTION 'Anonymous policy still depends on has_role';
  END IF;
END $$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
COMMIT;