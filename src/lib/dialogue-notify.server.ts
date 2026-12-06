import { dialogueChannelsToSend, dialogueNotifyText } from './dialogue-notify';

type Row = {
  id: number;
  user_id: string;
  event_key: string;
  title: string;
  payload: unknown;
  telegram_sent_at: string | null;
  push_sent_at: string | null;
  email_sent_at: string | null;
};

/**
 * 派送未送出嘅開發者對話通知（Telegram／推送／電郵），逐渠道記錄送達時間；失敗保留待下次重試。
 * eventKey 有值時只處理該則留言（留言後即時送），否則處理最近 7 日所有未完成列（排程重試）。
 */
export async function deliverDialogueNotifications(eventKey?: string) {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const { memberBotConfigured, tgRetry } = await import('./telegram.server');
  const { vapidConfig } = await import('./webpush.server');
  const { deliverEventPush } = await import('./notification-delivery.server');
  const counts = { rows: 0, tg: 0, push: 0, email: 0, failed: 0 };

  let q = db
    .from('watch_notifications')
    .select('id,user_id,event_key,title,payload,telegram_sent_at,push_sent_at,email_sent_at')
    .eq('event_type', 'dialogue_reply')
    .gte('created_at', new Date(Date.now() - 7 * 86400_000).toISOString())
    .or('telegram_sent_at.is.null,push_sent_at.is.null,email_sent_at.is.null')
    .order('id', { ascending: false })
    .limit(200);
  if (eventKey) q = q.eq('event_key', eventKey);
  const pending = await q;
  if (pending.error) throw new Error('dialogue_pending_failed');
  const rows = pending.data as Row[];
  if (!rows.length) return counts;

  const users = [...new Set(rows.map((r) => r.user_id))];
  const [prefs, links] = await Promise.all([
    db.from('notification_prefs').select('*').in('user_id', users),
    db.from('telegram_links').select('user_id,chat_id,dm_blocked').in('user_id', users),
  ]);
  if (prefs.error || links.error) throw new Error('dialogue_prefs_failed');

  const available = { telegram: memberBotConfigured(), push: !!vapidConfig(), email: true };
  for (const row of rows) {
    counts.rows++;
    const p = prefs.data.find((r) => r.user_id === row.user_id);
    const send = dialogueChannelsToSend(p, row, available);
    const payload = (row.payload ?? {}) as { snippet?: string; url?: string };
    const url = payload.url || '/dialogue';
    const snippet = payload.snippet || '';
    const patch: { telegram_sent_at?: string; push_sent_at?: string; email_sent_at?: string } = {};
    const now = () => new Date().toISOString();

    const link = links.data.find((l) => l.user_id === row.user_id);
    if (send.telegram && link && !link.dm_blocked) {
      const r = await tgRetry('sendMessage', { chat_id: link.chat_id, text: dialogueNotifyText(row.title, snippet, url), disable_web_page_preview: true });
      if (r.ok) { patch.telegram_sent_at = now(); counts.tg++; } else counts.failed++;
    }

    if (send.push) {
      const subs = await db.from('push_subscriptions').select('*').eq('user_id', row.user_id);
      if (!subs.error && subs.data.length) {
        let complete = true;
        for (const sub of subs.data) {
          const outcome = await deliverEventPush(row.user_id, row.event_key, sub, { title: row.title, body: snippet, url, tag: row.event_key }, 86400, async () => {});
          if (outcome !== 'accepted' && outcome !== 'already-accepted') complete = false;
        }
        if (complete) { patch.push_sent_at = now(); counts.push++; } else counts.failed++;
      }
    }

    if (send.email) {
      try {
        const user = await db.auth.admin.getUserById(row.user_id);
        const email = user.data.user?.email;
        if (email) {
          const { sendTemplateEmail } = await import('./email-templates/send-email');
          await sendTemplateEmail('dialogue-reply', email, {
            templateData: { title: row.title, snippet, url: `https://tianxi.racing${url}` },
            idempotencyKey: `dialogue-reply-${row.event_key}-${row.user_id}`,
          });
          // 已退訂（recipient_suppressed）都當完成，唔重試。
          patch.email_sent_at = now();
          counts.email++;
        }
      } catch {
        counts.failed++;
      }
    }

    if (Object.keys(patch).length) {
      const saved = await db.from('watch_notifications').update(patch).eq('id', row.id);
      if (saved.error) counts.failed++;
    }
  }
  return counts;
}
