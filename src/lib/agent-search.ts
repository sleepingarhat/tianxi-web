/** 公開 Search for Agents：經伺服器端已驗證 connector 搜尋公開網頁索引，與 Pro MCP 代理（/api/mcp）完全分開。 */
import type { SearchHit } from "./site-search.server";

export const AGENT_SEARCH_MAX = 8000;
export const AGENT_SEARCH_LIMIT = { windowMs: 60_000, max: 20 };

export function normalizeQuery(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().slice(0, AGENT_SEARCH_MAX).trim() : "";
}

/** QUERY body：JSON {"q":"..."} 或 text/plain。 */
export function queryFromBody(body: string, contentType: string): string {
  if (/json/i.test(contentType) || body.trim().startsWith("{")) {
    try { return normalizeQuery((JSON.parse(body) as { q?: unknown })?.q); } catch { /* 當純文字 */ }
  }
  return normalizeQuery(body);
}

export function hitsToMarkdown(hits: SearchHit[] | undefined): string {
  if (!hits?.length) return "No results found.";
  return hits.map((h) => `## (score: ${Number(h.score.toFixed(3))})\n\n${h.text}${h.url ? `\n\nSource: ${h.url}` : ""}`).join("\n\n---\n\n");
}

/** 簡單每 IP 固定窗口限流；只喺單一 Worker isolate 內有效，唔係全域保證。 */
const buckets = new Map<string, { start: number; n: number }>();
export function allowRequest(ip: string, now = Date.now()): boolean {
  if (buckets.size > 5000) for (const [k, v] of buckets) if (now - v.start > AGENT_SEARCH_LIMIT.windowMs) buckets.delete(k);
  const b = buckets.get(ip);
  if (!b || now - b.start > AGENT_SEARCH_LIMIT.windowMs) { buckets.set(ip, { start: now, n: 1 }); return true; }
  return ++b.n <= AGENT_SEARCH_LIMIT.max;
}

const md = (body: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(body, { status, headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "no-store", ...extra } });

export async function runAgentSearch(q: string, ip: string, search: (q: string) => Promise<SearchHit[]>): Promise<Response> {
  if (!allowRequest(ip)) return md("Too many requests.", 429, { "Retry-After": "60" });
  if (!q) return md("Missing query: use ?q= or a QUERY body.", 400);
  try {
    return md(hitsToMarkdown(await search(q)));
  } catch (e) {
    console.error("agent-search upstream failed", e instanceof Error ? e.message : "unknown");
    return md("Search temporarily unavailable.", 503, { "Retry-After": "30" });
  }
}
