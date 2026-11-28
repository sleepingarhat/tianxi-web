import { createFileRoute } from "@tanstack/react-router";

const deny = (status: number, message: string) =>
  Response.json({ jsonrpc: "2.0", error: { code: -32001, message }, id: null }, { status, headers: { "cache-control": "no-store", "www-authenticate": 'Bearer realm="tianxi-mcp"' } });

/** Pro 專屬 MCP 代理：驗證 txmcp_ Token（雜湊比對、未撤銷、持有人仍屬 Pro）後轉發至 Cloudflare AI Search MCP。 */
export const Route = createFileRoute("/api/mcp")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { parseBearer, sha256Hex, AI_SEARCH_BASE } = await import("@/lib/site-search.server");
        const token = parseBearer(request.headers.get("authorization"));
        if (!token) return deny(401, "需要 Pro 會員 MCP Token");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const row = await supabaseAdmin.from("pro_mcp_tokens").select("id,user_id,revoked_at").eq("token_hash", await sha256Hex(token)).maybeSingle();
        if (row.error) return deny(503, "暫時未能核實 Token");
        if (!row.data || row.data.revoked_at) return deny(401, "Token 無效或已撤銷");
        const { jobMembership } = await import("@/lib/job-membership.server");
        let hasPro = false;
        try { hasPro = (await jobMembership(row.data.user_id)).hasPro; } catch { return deny(503, "暫時未能核實會籍"); }
        if (!hasPro) return deny(403, "此功能只限 Pro 會員");
        const body = await request.text();
        if (body.length > 64_000) return deny(413, "請求過大");
        void supabaseAdmin.from("pro_mcp_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", row.data.id).then(() => undefined);
        const headers: Record<string, string> = { "content-type": "application/json", accept: request.headers.get("accept") ?? "application/json, text/event-stream" };
        const sid = request.headers.get("mcp-session-id");
        if (sid) headers["mcp-session-id"] = sid;
        const pv = request.headers.get("mcp-protocol-version");
        if (pv) headers["mcp-protocol-version"] = pv;
        const up = await fetch(`${AI_SEARCH_BASE}/mcp`, { method: "POST", headers, body, signal: AbortSignal.timeout(30_000) }).catch(() => null);
        if (!up) return deny(502, "上游暫時未能連接");
        const out = new Headers({ "cache-control": "no-store" });
        for (const h of ["content-type", "mcp-session-id"]) { const v = up.headers.get(h); if (v) out.set(h, v); }
        return new Response(up.body, { status: up.status, headers: out });
      },
      GET: async () => deny(405, "只接受 POST"),
    },
  },
});
