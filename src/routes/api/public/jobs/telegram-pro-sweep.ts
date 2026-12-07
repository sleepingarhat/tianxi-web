import {createFileRoute} from '@tanstack/react-router';
import {authenticateCronRequest} from '@/integrations/supabase/cron-auth';
export const Route=createFileRoute('/api/public/jobs/telegram-pro-sweep')({server:{handlers:{POST:async({request})=>{
  const denied=await authenticateCronRequest(request);if(denied)return denied;
  const {recordScheduledEngineHealth}=await import('@/lib/engine-health-monitor.server');await recordScheduledEngineHealth();
  // 心跳死信檢查：獨立於派彩工作，每小時核對 job_tick:* 是否停滯；告警失敗不影響本工作回應。
  const {runJobTickAlerts}=await import('@/lib/job-ticks-watch.server');const jobTickAlerts=await runJobTickAlerts();
  const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
  const {proChannelConfigured}=await import('@/lib/telegram.server');if(!proChannelConfigured())return Response.json({skipped:'telegram_not_configured',jobTickAlerts});
  const {runCryptoNotices}=await import('@/lib/crypto-notices.server');const cryptoNotices=await runCryptoNotices();
  const list=await db.from('telegram_links').select('user_id').not('pro_joined_at','is',null).is('pro_removed_at',null).order('last_checked_at',{nullsFirst:true}).limit(200);if(list.error)return Response.json({ok:false,jobTickAlerts},{status:502});
  const {reconcileProChannelAccess}=await import('@/lib/pro-channel-access.server');let removed=0,failed=0;
  // Every run checks current entitlement even before charging opens; payment failure can revoke access then too.
  for(const row of list.data){try{if(await reconcileProChannelAccess(row.user_id))removed++;const saved=await db.from('telegram_links').update({last_checked_at:new Date().toISOString()}).eq('user_id',row.user_id);if(saved.error)throw new Error('巡查時間未能儲存');}catch{failed++;}await new Promise(r=>setTimeout(r,50));}
  return Response.json({ok:failed===0,checked:list.data.length,removed,failed,cryptoNotices,jobTickAlerts},{status:failed?502:200});
}}}});