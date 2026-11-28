import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createMcpToken, listMcpTokens, revokeMcpToken } from "@/lib/site-search.functions";
import { Card } from "@/components/tx/ui";

export function McpTokens() {
  const qc = useQueryClient();
  const list = useServerFn(listMcpTokens), create = useServerFn(createMcpToken), revoke = useServerFn(revokeMcpToken);
  const q = useQuery({ queryKey: ["mcp-tokens"], queryFn: () => list() });
  const [fresh, setFresh] = useState<string | null>(null);
  const mk = useMutation({ mutationFn: () => create({ data: {} }), onSuccess: (r) => { setFresh(r.token); void qc.invalidateQueries({ queryKey: ["mcp-tokens"] }); } });
  const rv = useMutation({ mutationFn: (id: string) => revoke({ data: { id } }), onSuccess: () => void qc.invalidateQueries({ queryKey: ["mcp-tokens"] }) });
  return (
    <Card title="MCP 專屬 Token" en="Pro MCP">
      <p className="text-[12px] leading-relaxed text-ink-2">喺 AI 助手加入 MCP 伺服器 <code className="font-mono-tx">https://tianxi.racing/api/mcp</code>，以 Authorization: Bearer 帶上 Token。最多 3 個有效 Token；會籍失效即停用。</p>
      {fresh && <p className="mt-2 break-all rounded border border-gold bg-paper-2 p-2 font-mono-tx text-[11px] text-ink">{fresh}<span className="mt-1 block font-sans text-ink-3">請即保存，之後唔會再顯示。</span></p>}
      {mk.isError && <p className="mt-2 text-[12px] text-ink-3">{(mk.error as Error).message}</p>}
      <button type="button" onClick={() => mk.mutate()} disabled={mk.isPending} className="mt-3 rounded border border-gold px-3 py-1.5 text-[13px] text-ink">建立新 Token</button>
      <div className="mt-3 divide-y divide-hairline">
        {(q.data ?? []).map((t) => (
          <div key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-[12px]">
            <span className="min-w-0 truncate font-mono-tx text-ink-2">{t.token_prefix}… · {t.created_at.slice(0, 10)}{t.revoked_at ? " · 已撤銷" : ""}</span>
            {!t.revoked_at && <button type="button" onClick={() => rv.mutate(t.id)} className="shrink-0 text-ink-3 underline">撤銷</button>}
          </div>
        ))}
      </div>
    </Card>
  );
}
