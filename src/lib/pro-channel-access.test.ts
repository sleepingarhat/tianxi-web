import {beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({membership:vi.fn(),remove:vi.fn()}));
vi.mock('./job-membership.server',()=>({jobMembership:mocks.membership}));
vi.mock('./telegram-pro.server',()=>({removeProMember:mocks.remove}));
import {reconcileProChannelAccess} from './pro-channel-access.server';
beforeEach(()=>vi.resetAllMocks());
describe('channel entitlement reconciliation',()=>{
  it('no Pro removes channel access even before charging opens',async()=>{
    mocks.membership.mockResolvedValue({hasPro:false,gateOpen:false});expect(await reconcileProChannelAccess('owner')).toBe(true);expect(mocks.remove).toHaveBeenCalledWith('owner');
  });
  it('another valid entitlement retains channel access',async()=>{
    mocks.membership.mockResolvedValue({hasPro:true,gateOpen:true});expect(await reconcileProChannelAccess('owner')).toBe(false);expect(mocks.remove).not.toHaveBeenCalled();
  });
  it('unknown membership fails without pretending to remove',async()=>{
    mocks.membership.mockRejectedValue(new Error('unavailable'));await expect(reconcileProChannelAccess('owner')).rejects.toThrow();expect(mocks.remove).not.toHaveBeenCalled();
  });
  it('provider failure remains retryable, never reports removal success',async()=>{
    mocks.membership.mockResolvedValue({hasPro:false,gateOpen:true});mocks.remove.mockRejectedValue(new Error('failed'));await expect(reconcileProChannelAccess('owner')).rejects.toThrow('failed');
  });
});