import { createFileRoute } from "@tanstack/react-router";

const deny = (status: number, message: string) =>
  Response.json(
    { jsonrpc: "2.0", error: { code: -32001, message }, id: null },
    { status, headers: { "cache-control": "no-store", "www-authenticate": 'Bearer realm="tianxi-mcp"' } },
  );

/** Pro 專屬 MCP：雜湊 Token、撤銷狀態及持有人會籍全部由伺服器核實；搜尋經受保護接線。 */
export const Route = createFileRoute("/api/mcp")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { parseBearer, sha256Hex } = await import("@/lib/site-search.server");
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
        void supabaseAdmin.from("pro_mcp_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", row.data.id).then(() => undefined);
        const { searchMcpResponse } = await import("@/lib/search-mcp.server");
        return searchMcpResponse(body);
      },
      GET: async () => deny(405, "只接受 POST"),
    },
  },
});
