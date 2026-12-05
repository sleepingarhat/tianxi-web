import {buildPushPayload} from '@block65/webcrypto-web-push';
import {pushDisposition,validPushEndpoint} from './push-rules';
import type {Database} from '@/integrations/supabase/types';
import {p256} from '@noble/curves/nist.js';
import {sha256} from '@noble/hashes/sha2.js';
import {base64ToUint8Array,uint8ArrayToBase64} from 'uint8array-extras';
export type PushRow=Database['public']['Tables']['push_subscriptions']['Row'];
export function vapidConfig(){const material=process.env['VAPID_PRIVATE_KEY'];const subject=process.env['VAPID_SUBJECT'];if(!material || !subject)return null;try{const configuredPublic=process.env['VAPID_PUBLIC_KEY'];const secret=configuredPublic?base64ToUint8Array(material):sha256(new TextEncoder().encode(material));if(secret.length!==32)return null;const privateKey=configuredPublic?material:uint8ArrayToBase64(secret,{urlSafe:true});const publicKey=configuredPublic || uint8ArrayToBase64(p256.getPublicKey(secret,false),{urlSafe:true});return {publicKey,privateKey,subject};}catch{return null;}}
export async function deliverPush(row:PushRow,message:{title:string;body:string;url:string;tag:string},ttl=21600){
  const vapid=vapidConfig();if(!vapid)return false;const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');let status=0;
  try{if(!validPushEndpoint(row.endpoint))status=410;else{const payload=await buildPushPayload({data:JSON.stringify(message),options:{ttl,urgency:'normal'}},{endpoint:row.endpoint,expirationTime:null,keys:{p256dh:row.p256dh,auth:row.auth}},vapid);status=(await fetch(row.endpoint,{...payload,signal:AbortSignal.timeout(8000)})).status;}}catch{status=0;}
  const disposition=pushDisposition(status,row.fail_count);
  const saved=disposition==='delete'?await db.from('push_subscriptions').delete().eq('id',row.id):await db.from('push_subscriptions').update(disposition==='success'?{last_success_at:new Date().toISOString(),fail_count:0}:{fail_count:row.fail_count+1}).eq('id',row.id);
  if(saved.error)console.error('push_subscription_record_failed',saved.error);
  // A 200/201 provider response is an acceptance even if updating local subscription metadata fails.
  // Returning false here would make the next job resend an already accepted notification.
  return disposition==='success';
}