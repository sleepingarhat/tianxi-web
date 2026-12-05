import {beforeEach,describe,expect,it,vi} from 'vitest';

const mocks=vi.hoisted(()=>({sync:vi.fn(),jobMembership:vi.fn(),rpc:vi.fn()}));
vi.mock('@tanstack/react-start',()=>({createServerFn:()=>{const b={middleware:()=>b,inputValidator:()=>b,handler:(h:unknown)=>h};return b;}}));
vi.mock('./tier.server',()=>({requireTier:()=>({})}));
vi.mock('./telegram.server',()=>({memberBotConfigured:()=>true,proChannelConfigured:()=>true,tg:vi.fn()}));
vi.mock('./telegram-pro.server',()=>({syncProChannelMembership:mocks.sync,removeProMember:vi.fn()}));
vi.mock('./job-membership.server',()=>({jobMembership:mocks.jobMembership}));
vi.mock('@/integrations/supabase/client.server',()=>({supabaseAdmin:{rpc:mocks.rpc}}));

import {getTelegramLink,requestProChannelInvite} from './telegram.functions';

type Handler=(input:{context:{userId:string;supabase:unknown}})=>Promise<any>;
const linked={telegram_username:'member',telegram_user_id:123,dm_blocked:false,pro_joined_at:null,pro_removed_at:null,chat_id:123};
function context(row=linked){
  const maybeSingle=vi.fn().mockResolvedValue({data:row,error:null});
  const eq=vi.fn().mockReturnValue({maybeSingle});
  const select=vi.fn().mockReturnValue({eq});
  return {userId:'user-1',supabase:{from:()=>({select})}};
}

beforeEach(()=>{
  vi.clearAllMocks();
  mocks.jobMembership.mockResolvedValue({hasPro:true});
});

describe('帳戶 Pro 頻道狀態',()=>{
  it('將 Telegram 核實的管理員身份交給帳戶頁',async()=>{
    mocks.sync.mockResolvedValue({joined:true,verified:true,role:'administrator',recordSynced:true});
    const result=await (getTelegramLink as unknown as Handler)({context:context()});
    expect(result).toMatchObject({proJoined:true,proVerified:true,proRole:'administrator'});
    expect(mocks.sync).toHaveBeenCalledWith({userId:'user-1',telegramUserId:123,proJoinedAt:null,proRemovedAt:null});
  });

  it('非 Pro 不可申請邀請，亦不查頻道或扣名額',async()=>{
    mocks.jobMembership.mockResolvedValue({hasPro:false});
    await expect((requestProChannelInvite as unknown as Handler)({context:context()})).rejects.toThrow('Pro 頻道只限 Pro 會員');
    expect(mocks.sync).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('已加入時不再浪費每日邀請名額',async()=>{
    mocks.sync.mockResolvedValue({joined:true,verified:true,role:'administrator',recordSynced:true});
    const result=await (requestProChannelInvite as unknown as Handler)({context:context()});
    expect(result).toEqual({url:null,alreadyJoined:true});
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
