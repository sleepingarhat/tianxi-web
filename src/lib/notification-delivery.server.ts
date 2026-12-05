import type { PushRow } from './webpush.server';
import { deliverPush } from './webpush.server';
import { undeliveredWatchRows, watchPushDigest } from './watch-digest';

export type PushDeliveryOutcome = 'accepted' | 'already-accepted' | 'retry' | 'receipt-failed';
export type PushDeliveryCounts = { push_sent: number; push_failed: number };

/** Only a new provider acceptance increments push_sent; existing receipts are complete but not new sends. */
export function applyPushDeliveryOutcome(counts: PushDeliveryCounts, outcome: PushDeliveryOutcome): boolean {
  if (outcome === 'accepted') counts.push_sent += 1;
  if (outcome === 'retry' || outcome === 'receipt-failed') counts.push_failed += 1;
  return outcome === 'accepted' || outcome === 'already-accepted';
}

type WatchRow = { id: string | number; event_key: string; title: string; event_type: string; created_at: string };

/** Record each accepted activity per device even when the next retry has a different batch. */
export async function deliverWatchDigest(
  uid: string,
  rows: WatchRow[],
  sub: PushRow,
  renew: () => Promise<void>,
): Promise<PushDeliveryOutcome> {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const receipts = await db
    .from('push_delivery_receipts')
    .select('event_key')
    .eq('user_id', uid)
    .eq('subscription_id', sub.id)
    .in('event_key', rows.map((r) => r.event_key));
  if (receipts.error) throw new Error('push_receipt_unavailable');

  const pending = undeliveredWatchRows(rows, receipts.data);
  const digest = watchPushDigest(pending);
  if (!digest) return 'already-accepted';
  await renew();
  if (!(await deliverPush(sub, digest.message, digest.ttl))) return 'retry';

  const saved = await db.from('push_delivery_receipts').upsert(
    pending.map((r) => ({ user_id: uid, event_key: r.event_key, subscription_id: sub.id })),
    { onConflict: 'user_id,event_key,subscription_id' },
  );
  // Provider acceptance without a durable receipt is explicitly retryable and must not mark the event complete.
  return saved.error ? 'receipt-failed' : 'accepted';
}

export async function renewNotificationLease(key: string, owner: string) {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const result = await db.rpc('renew_notification_job', { k: key, oid: owner });
  if (result.error || !result.data) throw new Error('notification_lease_lost');
}

/** A provider receipt belongs to one event and one device, never to all devices. */
export async function deliverEventPush(
  uid: string,
  eventKey: string,
  sub: PushRow,
  message: Parameters<typeof deliverPush>[1],
  ttl: number,
  renew: () => Promise<void>,
): Promise<PushDeliveryOutcome> {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const receipt = await db
    .from('push_delivery_receipts')
    .select('delivered_at')
    .eq('user_id', uid)
    .eq('event_key', eventKey)
    .eq('subscription_id', sub.id)
    .maybeSingle();
  if (receipt.error) throw new Error('push_receipt_unavailable');
  if (receipt.data) return 'already-accepted';

  await renew();
  if (!(await deliverPush(sub, message, ttl))) return 'retry';
  const saved = await db.from('push_delivery_receipts').upsert(
    { user_id: uid, event_key: eventKey, subscription_id: sub.id },
    { onConflict: 'user_id,event_key,subscription_id' },
  );
  return saved.error ? 'receipt-failed' : 'accepted';
}
