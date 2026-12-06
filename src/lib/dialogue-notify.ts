/** 與開發者對話通知：純規則（邊個渠道應該送）。 */
export type DialogueChannelPrefs = {
  dialogue_enabled?: boolean | null;
  telegram_enabled?: boolean | null;
  push_enabled?: boolean | null;
  email_enabled?: boolean | null;
};

export type DialogueChannelState = {
  telegram_sent_at: string | null;
  push_sent_at: string | null;
  email_sent_at: string | null;
};

/** 未設定偏好 = 預設開對話通知同電郵；Telegram／推送要會員自己開過。已送出嘅渠道唔再送。 */
export function dialogueChannelsToSend(
  prefs: DialogueChannelPrefs | null | undefined,
  row: DialogueChannelState,
  available: { telegram: boolean; push: boolean; email: boolean },
): { telegram: boolean; push: boolean; email: boolean } {
  const enabled = prefs?.dialogue_enabled ?? true;
  if (!enabled) return { telegram: false, push: false, email: false };
  return {
    telegram: available.telegram && !!prefs?.telegram_enabled && !row.telegram_sent_at,
    push: available.push && !!prefs?.push_enabled && !row.push_sent_at,
    email: available.email && (prefs?.email_enabled ?? true) && !row.email_sent_at,
  };
}

export function dialogueNotifyText(title: string, snippet: string, url: string): string {
  return `${title}\n「${snippet}」\nhttps://tianxi.racing${url}`;
}
