import { searchUpstream, type SearchHit } from './site-search.server';

const rpcError = (id: string | number | null, code: number, message: string, status = 200) =>
  Response.json({ jsonrpc: '2.0', error: { code, message }, id }, { status, headers: { 'cache-control': 'no-store' } });

/** Local Pro-authorized MCP facade. It never calls Cloudflare's unauthenticated public MCP endpoint. */
export async function searchMcpResponse(bodyText: string, search: (query: string) => Promise<SearchHit[]> = searchUpstream): Promise<Response> {
  if (bodyText.length > 64_000) return rpcError(null, -32600, '請求過大', 413);
  let input: unknown;
  try { input = JSON.parse(bodyText); } catch { return rpcError(null, -32700, 'JSON 格式無效', 400); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return rpcError(null, -32600, '請求格式無效', 400);
  const request = input as Record<string, unknown>;
  if (request['jsonrpc'] !== '2.0' || typeof request['method'] !== 'string') return rpcError(null, -32600, 'JSON-RPC 請求格式無效', 400);
  const rawId = request['id'];
  const id = typeof rawId === 'string' || typeof rawId === 'number' ? rawId : null;
  const method = request['method'];
  if (!Object.prototype.hasOwnProperty.call(request, 'id')) return new Response(null, { status: 202, headers: { 'cache-control': 'no-store' } });
  const result = (value: unknown) => Response.json({ jsonrpc: '2.0', result: value, id }, { headers: { 'cache-control': 'no-store' } });
  if (method === 'ping') return result({});

  if (method === 'initialize') {
    return result({
      protocolVersion: '2025-03-26',
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'tianxi', title: '天喜', version: '1.0.0' },
      instructions: '搜尋天喜香港賽馬公開資料、凍結說明及開發日誌。',
    });
  }
  if (method === 'tools/list') {
    return result({ tools: [{ name: 'search', title: '天喜站內搜尋', description: '搜尋天喜香港賽馬內容', inputSchema: { type: 'object', properties: { query: { type: 'string', description: '搜尋字眼' } }, required: ['query'], additionalProperties: false } }] });
  }
  if (method !== 'tools/call') return rpcError(id, -32601, '方法不存在');
  const params = request['params'];
  if (!params || typeof params !== 'object' || Array.isArray(params)) return rpcError(id, -32602, '參數無效');
  const p = params as Record<string, unknown>;
  const args = p['arguments'];
  const query = args && typeof args === 'object' && !Array.isArray(args) ? (args as Record<string, unknown>)['query'] : null;
  if (p['name'] !== 'search' || typeof query !== 'string' || !query.trim() || query.trim().length > 200) return rpcError(id, -32602, '需要 1–200 字搜尋字眼');
  try {
    const hits = await search(query.trim());
    return result({ content: [{ type: 'text', text: hits.length ? JSON.stringify({ hits }) : '冇搵到相關內容。' }], structuredContent: { hits }, isError: false });
  } catch {
    return rpcError(id, -32603, '搜尋暫時未能使用', 502);
  }
}
