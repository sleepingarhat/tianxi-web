import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';

const mocks=vi.hoisted(()=>({
  tgRetry:vi.fn(),update:vi.fn(),select:vi.fn(),eq:vi.fn(),is:vi.fn(),maybeSingle:vi.fn(),updateSelect:vi.fn(),
}));
vi.mock('./telegram.server',()=>({tgRetry:mocks.tgRetry}));
vi.mock('@/integrations/supabase/client.server',()=>({supabaseAdmin:{from:()=>({update:mocks.update,select:mocks.select})}}));

import {isActiveProChatMember,removeProMember,syncProChannelMembership} from './telegram-pro.server';

const input={userId:'user-1',telegramUserId:123,proJoinedAt:null,proRemovedAt:null};
const linked={user_id:'user-1',telegram_user_id:123,chat_id:123,pro_joined_at:'2026-12-01T00:00:00Z',pro_removed_at:null};

beforeEach(()=>{
  vi.clearAllMocks();
  vi.stubEnv('TELEGRAM_PRO_CHAT_ID','-1001234567890');
  const builder={eq:mocks.eq,is:mocks.is,maybeSingle:mocks.maybeSingle,select:mocks.updateSelect};
  mocks.eq.mockReturnValue(builder);
  mocks.is.mockReturnValue(builder);
  mocks.update.mockReturnValue(builder);
  mocks.select.mockReturnValue(builder);
  mocks.updateSelect.mockResolvedValue({data:[{user_id:'user-1'}],error:null});
  mocks.maybeSingle.mockResolvedValue({data:linked,error:null});
});
afterEach(()=>vi.unstubAllEnvs());

describe('Pro 頻道即時成員身份',()=>{
  it.each(['creator','administrator','member'])('%s 都視為已加入',status=>{
    expect(isActiveProChatMember({status})).toBe(true);
  });
  it('restricted 只有 is_member=true 才是成員',()=>{
    expect(isActiveProChatMember({status:'restricted',is_member:true})).toBe(true);
    expect(isActiveProChatMember({status:'restricted',is_member:false})).toBe(false);
  });
  it.each(['left','kicked'])('%s 不視為已加入',status=>{
    expect(isActiveProChatMember({status})).toBe(false);
  });

  it('直接成為管理員而無 join_request 紀錄，也會核實並補回狀態',async()=>{
    mocks.tgRetry.mockResolvedValue({ok:true,result:{status:'administrator'}});
    await expect(syncProChannelMembership(input)).resolves.toEqual({joined:true,verified:true,role:'administrator',recordSynced:true});
    expect(mocks.tgRetry).toHaveBeenCalledWith('getChatMember',{chat_id:'-1001234567890',user_id:123});
    expect(mocks.update).toHaveBeenCalledWith({pro_joined_at:expect.any(String),pro_removed_at:null});
    expect(mocks.eq).toHaveBeenCalledWith('user_id','user-1');
    expect(mocks.eq).toHaveBeenCalledWith('telegram_user_id',123);
    expect(mocks.is).toHaveBeenCalledWith('pro_joined_at',null);
    expect(mocks.is).toHaveBeenCalledWith('pro_removed_at',null);
  });

  it('官方顯示已離開時，不沿用舊 joined 紀錄',async()=>{
    mocks.tgRetry.mockResolvedValue({ok:true,result:{status:'left'}});
    await expect(syncProChannelMembership({...input,proJoinedAt:'2026-12-01T00:00:00Z'})).resolves.toMatchObject({joined:false,verified:true,role:'left'});
    expect(mocks.update).toHaveBeenCalledWith({pro_removed_at:expect.any(String)});
  });

  it('重新連結後舊 Telegram 結果不會覆寫新身份',async()=>{
    mocks.tgRetry.mockResolvedValue({ok:true,result:{status:'member'}});
    mocks.updateSelect.mockResolvedValue({data:[],error:null});
    await expect(syncProChannelMembership(input)).resolves.toMatchObject({joined:true,verified:true,recordSynced:false});
    expect(mocks.eq).toHaveBeenCalledWith('telegram_user_id',123);
  });

  it('Telegram 暫時不可用時保留舊狀態並明確標為未核實',async()=>{
    mocks.tgRetry.mockResolvedValue({ok:false,description:'暫時未能連接'});
    await expect(syncProChannelMembership({...input,proJoinedAt:'2026-12-01T00:00:00Z'})).resolves.toEqual({joined:true,verified:false,role:null,recordSynced:false});
    expect(mocks.update).not.toHaveBeenCalled();
  });
});

describe('解除 Telegram 連結前的頻道移除',()=>{
  it.each(['creator','administrator'])('%s 不可被 Bot 移除，必須先取消管理權限',async status=>{
    mocks.tgRetry.mockResolvedValue({ok:true,result:{status}});
    await expect(removeProMember('user-1',false)).rejects.toThrow('請先喺 Telegram 取消管理權限或離開頻道');
    expect(mocks.tgRetry).toHaveBeenCalledTimes(1);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('一般成員先由伺服器移除，再標記舊身份',async()=>{
    mocks.tgRetry.mockResolvedValue({ok:true,result:{status:'member'}});
    await expect(removeProMember('user-1',false)).resolves.toBeUndefined();
    expect(mocks.tgRetry).toHaveBeenCalledWith('banChatMember',expect.objectContaining({user_id:123}));
    expect(mocks.tgRetry).toHaveBeenCalledWith('unbanChatMember',{chat_id:'-1001234567890',user_id:123,only_if_banned:true});
    expect(mocks.eq).toHaveBeenCalledWith('telegram_user_id',123);
  });

  it('已離開者不需封鎖，但仍完成伺服器狀態移除',async()=>{
    mocks.tgRetry.mockResolvedValue({ok:true,result:{status:'left'}});
    await expect(removeProMember('user-1',false)).resolves.toBeUndefined();
    expect(mocks.tgRetry).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledWith({pro_removed_at:expect.any(String)});
  });

  it('身份核實失敗時 fail-closed，不刪除連結或假裝移除',async()=>{
    mocks.tgRetry.mockResolvedValue({ok:false});
    await expect(removeProMember('user-1',false)).rejects.toThrow('未能核實頻道身份');
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
