import {tgRetry} from './telegram.server';

export type ProChatMember={status:string;is_member?:boolean};
export type ProMembershipState={joined:boolean;verified:boolean;role:string|null;recordSynced:boolean};

export function isActiveProChatMember(member:ProChatMember):boolean{
  return ['creator','administrator','member'].includes(member.status) || (member.status==='restricted' && member.is_member===true);
}

/** Telegram 才是頻道成員的來源；直接加入或管理員不會經過 join_request 舊紀錄。 */
export async function syncProChannelMembership(input:{
  userId:string;
  telegramUserId:number;
  proJoinedAt:string|null;
  proRemovedAt:string|null;
}):Promise<ProMembershipState>{
  const storedJoined=!!input.proJoinedAt && !input.proRemovedAt;
  const chat=process.env['TELEGRAM_PRO_CHAT_ID'];
  if(!chat)return {joined:storedJoined,verified:false,role:null,recordSynced:false};
  const response=await tgRetry<ProChatMember>('getChatMember',{chat_id:chat,user_id:input.telegramUserId});
  if(!response.ok || !response.result)return {joined:storedJoined,verified:false,role:null,recordSynced:false};
  const joined=isActiveProChatMember(response.result);
  let recordSynced=true;
  if(joined!==storedJoined){
    const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
    const now=new Date().toISOString();
    const patch=joined
      ? {pro_joined_at:input.proJoinedAt ?? now,pro_removed_at:null}
      : {pro_removed_at:now};
    let query=supabaseAdmin.from('telegram_links').update(patch).eq('user_id',input.userId).eq('telegram_user_id',input.telegramUserId);
    query=input.proJoinedAt ? query.eq('pro_joined_at',input.proJoinedAt) : query.is('pro_joined_at',null);
    query=input.proRemovedAt ? query.eq('pro_removed_at',input.proRemovedAt) : query.is('pro_removed_at',null);
    const saved=await query.select('user_id');
    recordSynced=!saved.error && saved.data?.length===1;
  }
  return {joined,verified:true,role:response.result.status,recordSynced};
}

export async function removeProMember(uid:string,notify=true){
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const r=await supabaseAdmin.from('telegram_links').select('*').eq('user_id',uid).maybeSingle();if(r.error)throw new Error('Telegram 會籍未能核實');
  if(!r.data?.pro_joined_at || r.data.pro_removed_at)return;
  const chat=process.env['TELEGRAM_PRO_CHAT_ID'];if(!chat)throw new Error('Pro 頻道尚未設定');
  const current=await tgRetry<ProChatMember>('getChatMember',{chat_id:chat,user_id:r.data.telegram_user_id});
  if(!current.ok || !current.result)throw new Error('未能核實頻道身份，暫時唔可以解除連結');
  if(current.result.status==='creator' || current.result.status==='administrator')throw new Error('你係 Pro 頻道管理員／擁有人；請先喺 Telegram 取消管理權限或離開頻道，再解除連結');
  if(isActiveProChatMember(current.result)){
    const ban=await tgRetry('banChatMember',{chat_id:chat,user_id:r.data.telegram_user_id,until_date:Math.floor(Date.now()/1000)+60,revoke_messages:false});if(!ban.ok)throw new Error(ban.description ?? '移除未能完成');
    const unban=await tgRetry('unbanChatMember',{chat_id:chat,user_id:r.data.telegram_user_id,only_if_banned:true});if(!unban.ok)throw new Error(unban.description ?? '解除封鎖未能完成');
  }
  const updated=await supabaseAdmin.from('telegram_links').update({pro_removed_at:new Date().toISOString()}).eq('user_id',uid).eq('telegram_user_id',r.data.telegram_user_id);if(updated.error)throw new Error('移除紀錄未能儲存');
  if(notify)await tgRetry('sendMessage',{chat_id:r.data.chat_id,text:'你嘅天喜 Pro 會籍已到期，已暫時移出 Pro 頻道。續訂後可喺個人頁重新申請加入：https://tianxi.racing/membership'});
}