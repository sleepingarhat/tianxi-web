import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireTier } from "./tier.server";

/** Pro：站內 AI 搜尋。伺服器核實 Pro 後先轉發，瀏覽器唔直接接觸上游。 */
export const searchSite = createServerFn({ method: "POST" })
  .middleware([requireTier("pro")])
  .inputValidator((d: unknown) => z.object({ query: z.string().trim().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { searchUpstream } = await import("./site-search.server");
    try {
      return { hits: await searchUpstream(data.query), error: null as string | null };
    } catch (e) {
      console.error("site search failed", e);
      return { hits: [], error: "搜尋暫時未能使用，請稍後再試" };
    }
  });

export const listMcpTokens = createServerFn({ method: "POST" })
  .middleware([requireTier("pro")])
  .handler(async ({ context }) => {
    const r = await context.supabase
      .from("pro_mcp_tokens")
      .select("id,token_prefix,label,created_at,last_used_at,revoked_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (r.error) throw new Error("未能讀取 Token");
    return r.data ?? [];
  });

export const createMcpToken = createServerFn({ method: "POST" })
  .middleware([requireTier("pro")])
  .inputValidator((d: unknown) => z.object({ label: z.string().trim().max(40).optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const { newMcpToken, sha256Hex } = await import("./site-search.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const active = await supabaseAdmin.from("pro_mcp_tokens").select("id", { count: "exact", head: true }).eq("user_id", context.userId).is("revoked_at", null);
    if ((active.count ?? 0) >= 3) throw new Error("最多同時保留 3 個有效 Token，請先撤銷舊嘅");
    const token = newMcpToken();
    const ins = await supabaseAdmin.from("pro_mcp_tokens").insert({ user_id: context.userId, token_hash: await sha256Hex(token), token_prefix: token.slice(0, 12), label: data.label || null });
    if (ins.error) throw new Error("未能建立 Token");
    return { token };
  });

export const revokeMcpToken = createServerFn({ method: "POST" })
  .middleware([requireTier("pro")])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const r = await supabaseAdmin.from("pro_mcp_tokens").update({ revoked_at: new Date().toISOString() }).eq("id", data.id).eq("user_id", context.userId).is("revoked_at", null);
    if (r.error) throw new Error("未能撤銷 Token");
    return { ok: true };
  });
