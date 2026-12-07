import {afterEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({record:vi.fn(),write:vi.fn()}));
vi.mock('./ops-history.server',()=>({recordModelGates:mocks.record,writeOpsEvent:mocks.write}));
import {recordScheduledEngineHealth} from './engine-health-monitor.server';
afterEach(()=>{vi.unstubAllGlobals();vi.clearAllMocks();});
describe('scheduled health persistence',()=>{
  it('managed job saves official checks',async()=>{
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{"checks":[]}')));
    expect(await recordScheduledEngineHealth()).toBe(true);expect(mocks.record).toHaveBeenCalledWith({checks:[]});
  });
  it('failed read records scheduled error, no manufactured gates',async()=>{
    vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('failed')));
    expect(await recordScheduledEngineHealth()).toBe(false);expect(mocks.record).not.toHaveBeenCalled();expect(mocks.write).toHaveBeenCalledWith(expect.objectContaining({source:'engine-health',kind:'api_error'}));
  });
});