import { boundedRead } from './bounded-read.server';
import { watchFeedSenderSecret } from './shared-secret.server';
export async function readOwnedWatchFeed(userId:string, ids:string[], days:14|30) {
  // Callers must verify ownership every time, even before a warm cache read.
  const sorted=[...new Set(ids)].sort();
  const since=new Date(Date.now()+8*3600000-days*86400000).toISOString().slice(0,10);
  return boundedRead(`watch:${userId}:${days}:${since}:${sorted.join(',')}`,60_000,async()=>{
    const secret=watchFeedSenderSecret();if(!secret)throw new Error('動態來源暫時讀取唔到');
    const response=await fetch(`https://tianxi-backend.tianxi-entertainment.workers.dev/api/watch/events?horse_ids=${encodeURIComponent(sorted.join(','))}&since=${since}&trackwork=all`,{headers:{'x-cron-secret':secret},signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('動態來源暫時讀取唔到');
    return response.json();
  });
}