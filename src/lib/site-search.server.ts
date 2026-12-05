/** Cloudflare AI Search upstream（站內搜尋同 MCP 共用）。只喺伺服器使用，經受保護連接呼叫。 */
export const AI_SEARCH_ID = "search-for-agents-cb362ae9db1820db68a6160e6a06de95";

export type SearchHit = { text: string; url: string | null; score: number };

type SearchResponse = {
  success?: boolean;
  errors?: Array<{ message?: string }>;
  result?: {
    data?: Array<{
      filename?: string;
      score?: number;
      content?: Array<{ text?: string; type?: string }>;
    }>;
  };
};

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
  return m?.[1] ?? null;
}

export function parseSearchHits(body: SearchResponse): SearchHit[] {
  if (!body.success) throw new Error(body.errors?.[0]?.message || "upstream_search_failed");
  return (body.result?.data ?? []).slice(0, 8).map((item) => {
    const key = item.filename ?? null;
    return {
      text: (item.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("\n").trim().slice(0, 600),
      url: key && /^https:\/\/(www\.)?tianxi\.racing\//.test(key) ? key : null,
      score: Number(item.score ?? 0),
    };
  }).filter((hit) => hit.text.length > 0);
}

export async function searchUpstream(query: string): Promise<SearchHit[]> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["CLOUDFLARE_API_KEY"];
  const account = process.env["CLOUDFLARE_ACCOUNT_ID"];
  if (!lovableKey || !connectionKey || !account) throw new Error("search_not_configured");
  const base = (process.env["CONNECTOR_GATEWAY_BASE_URL"] ?? "https://connector-gateway.lovable.dev").replace(/\/$/, "");
  const r = await fetch(`${base}/cloudflare/client/v4/accounts/${account}/autorag/rags/${AI_SEARCH_ID}/search`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${lovableKey}`,
      "x-connection-api-key": connectionKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({ query, max_num_results: 8 }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`upstream ${r.status}`);
  return parseSearchHits((await r.json()) as SearchResponse);
}
