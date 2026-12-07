import { afterEach, describe, expect, it, vi } from 'vitest';
const writes=vi.hoisted(()=>({recordModelGates:vi.fn(),writeOpsEvent:vi.fn()}));
vi.mock('@tanstack/react-router',()=>({createFileRoute:()=> (o:unknown)=>o}));
vi.mock('./ops-history.server',()=>writes);
import { Route } from '@/routes/api/public/engine-health';
const handler=(Route as unknown as {server:{handlers:{GET:()=>Promise<Response>}}}).server.handlers.GET;
afterEach(()=>{vi.unstubAllGlobals();vi.clearAllMocks();});
describe('public health reads never persist',()=>{
  it.each([200,503])('HTTP %s does not write monitoring events',async status=>{
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{"ok":true}',{status})));
    expect((await handler()).status).toBe(status);
    expect(writes.recordModelGates).not.toHaveBeenCalled();expect(writes.writeOpsEvent).not.toHaveBeenCalled();
  });
  it('network failure does not write monitoring events',async()=>{
    vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('network')));
    expect((await handler()).status).toBe(502);expect(writes.writeOpsEvent).not.toHaveBeenCalled();
  });
});