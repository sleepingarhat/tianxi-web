import { describe, expect, it } from 'vitest';
import { dialogueChannelsToSend } from './dialogue-notify';

const fresh = { telegram_sent_at: null, push_sent_at: null, email_sent_at: null };
const all = { telegram: true, push: true, email: true };

describe('開發者對話通知渠道', () => {
  it('三種渠道都開就三種都送', () => {
    expect(dialogueChannelsToSend({ telegram_enabled: true, push_enabled: true }, fresh, all)).toEqual(all);
  });
  it('未設定偏好只送電郵（Telegram／推送要自己開）', () => {
    expect(dialogueChannelsToSend(null, fresh, all)).toEqual({ telegram: false, push: false, email: true });
  });
  it('關閉對話通知就乜都唔送', () => {
    expect(dialogueChannelsToSend({ dialogue_enabled: false, telegram_enabled: true }, fresh, all)).toEqual({ telegram: false, push: false, email: false });
  });
  it('已送出嘅渠道唔會重送', () => {
    const r = dialogueChannelsToSend({ telegram_enabled: true, push_enabled: true }, { ...fresh, telegram_sent_at: 'x', email_sent_at: 'y' }, all);
    expect(r).toEqual({ telegram: false, push: true, email: false });
  });
});
