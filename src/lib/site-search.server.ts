/** Cloudflare AI Search upstream（站內搜尋同 MCP 代理共用）。只喺伺服器使用。 */
export const AI_SEARCH_BASE = "https://a17640ad-287f-4bf2-bb30-7866555e1f16.search.ai.cloudflare.com";

export type SearchHit = { text: string; url: string | null; score: number };

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function newMcpToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return "txmcp_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 只接受 Authorization: Bearer txmcp_<64 hex>。 */
export function parseBearer(header: string | null): string | null {
  const m = /^Bearer (txmcp_[0-9a-f]{64})$/.exec(header?.trim() ?? "");
  return m ? m[1]! : null;
}

export async function searchUpstream(query: string): Promise<SearchHit[]> {
  const r = await fetch(`${AI_SEARCH_BASE}/search`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`upstream ${r.status}`);
  const body = (await r.json()) as { result?: { chunks?: Array<{ text?: string; score?: number; item?: { key?: string } }> } };
  return (body.result?.chunks ?? []).slice(0, 8).map((c) => {
    const key = c.item?.key ?? null;
    return {
      text: String(c.text ?? "").slice(0, 600),
      url: key && /^https:\/\/(www\.)?tianxi\.racing\//.test(key) ? key : null,
      score: Number(c.score ?? 0),
    };
  });
}
