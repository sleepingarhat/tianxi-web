import { afterEach, describe, expect, it, vi } from 'vitest';
import { AI_SEARCH_ID, searchUpstream } from './site-search.server';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
function configure() {
  vi.stubEnv('LOVABLE_API_KEY', 'lovable-test');
  vi.stubEnv('CLOUDFLARE_API_KEY', 'connection-test');
  vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', 'account-test');
  vi.stubEnv('CONNECTOR_GATEWAY_BASE_URL', 'https://gateway.test');
}

describe('受保護 AI Search 接線', () => {
  it('uses the authenticated gateway and parses result.data content', async () => {
    configure();
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({ success: true, result: { data: [{ filename: 'https://tianxi.racing/dev-log', score: 1, content: [{ type: 'text', text: '凍結說明' }] }] } }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(searchUpstream('凍結')).resolves.toEqual([{ text: '凍結說明', url: 'https://tianxi.racing/dev-log', score: 1 }]);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(`https://gateway.test/cloudflare/client/v4/accounts/account-test/autorag/rags/${AI_SEARCH_ID}/search`);
    expect(init?.headers).toMatchObject({ authorization: 'Bearer lovable-test', 'x-connection-api-key': 'connection-test' });
    expect(JSON.parse(String(init?.body))).toEqual({ query: '凍結', max_num_results: 8 });
  });

  it('fails closed without credentials and preserves upstream failure status', async () => {
    vi.stubEnv('LOVABLE_API_KEY', '');
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
    await expect(searchUpstream('凍結')).rejects.toThrow('search_not_configured');
    expect(fetchMock).not.toHaveBeenCalled();
    configure();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('denied', { status: 403 })));
    await expect(searchUpstream('凍結')).rejects.toThrow('upstream 403');
  });
});
