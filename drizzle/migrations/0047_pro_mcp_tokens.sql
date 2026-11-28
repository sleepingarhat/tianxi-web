CREATE TABLE public.pro_mcp_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  token_prefix text NOT NULL,
  label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
CREATE INDEX pro_mcp_tokens_user_idx ON public.pro_mcp_tokens(user_id);
REVOKE ALL ON public.pro_mcp_tokens FROM anon, authenticated;
GRANT SELECT (id, user_id, token_prefix, label, created_at, last_used_at, revoked_at) ON public.pro_mcp_tokens TO authenticated;
GRANT ALL ON public.pro_mcp_tokens TO service_role;
ALTER TABLE public.pro_mcp_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner reads own mcp tokens" ON public.pro_mcp_tokens FOR SELECT TO authenticated USING (user_id = auth.uid());