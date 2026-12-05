import { describe, expect, it, vi } from 'vitest';
import { searchMcpResponse } from './search-mcp.server';

async function call(method: string, params?: unknown) {
  const search = vi.fn(async () => [{ text: '凍結說明', url: 'https://tianxi.racing/dev-log', score: 1 }]);
  const response = await searchMcpResponse(JSON.stringify({ jsonrpc: '2.0', id: 7, method, params }), search);
  return { response, body: await response.json(), search };
}

describe('受保護站內 MCP', () => {
  it('initialize 提供天喜工具能力', async () => {
    const { response, body } = await call('initialize', { protocolVersion: '2025-03-26' });
    expect(response.status).toBe(200);
    expect(body.result.serverInfo).toMatchObject({ name: 'tianxi', title: '天喜' });
    expect(body.result.capabilities.tools).toEqual({ listChanged: false });
  });

  it('tools/list 只公開搜尋工具', async () => {
    const { body } = await call('tools/list');
    expect(body.result.tools).toHaveLength(1);
    expect(body.result.tools[0]).toMatchObject({ name: 'search', inputSchema: { additionalProperties: false } });
  });

  it('tools/call 使用受保護搜尋並回傳結構化結果', async () => {
    const { body, search } = await call('tools/call', { name: 'search', arguments: { query: '  凍結  ' } });
    expect(search).toHaveBeenCalledWith('凍結');
    expect(body.result.structuredContent.hits[0]).toMatchObject({ text: '凍結說明', url: 'https://tianxi.racing/dev-log' });
    expect(body.result.isError).toBe(false);
  });

  it('ping 回空結果，notification 不回應亦不觸發搜尋', async () => {
    expect((await call('ping')).body.result).toEqual({});
    const search = vi.fn();
    for (const method of ['notifications/initialized', 'notifications/cancelled', 'tools/call']) {
      const response = await searchMcpResponse(JSON.stringify({ jsonrpc: '2.0', method, params: { name: 'search', arguments: { query: '凍結' } } }), search);
      expect(response.status).toBe(202);
      expect(await response.text()).toBe('');
    }
    expect(search).not.toHaveBeenCalled();
  });

  it('拒絕其他工具及空白搜尋', async () => {
    expect((await call('tools/call', { name: 'delete', arguments: {} })).body.error.code).toBe(-32602);
    expect((await call('tools/call', { name: 'search', arguments: { query: ' ' } })).body.error.code).toBe(-32602);
  });
});
