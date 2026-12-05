import { afterEach, describe, expect, it, vi } from 'vitest';
import { base64ToUint8Array, uint8ArrayToBase64 } from 'uint8array-extras';
import { vapidConfig } from './webpush.server';

const PRIVATE = uint8ArrayToBase64(new Uint8Array(32).fill(7), { urlSafe: true }).slice(0, 43);
afterEach(() => { vi.unstubAllEnvs(); });

describe('VAPID 推送設定', () => {
  it('derives a standards-shaped public key from platform-generated secret material', () => {
    vi.stubEnv('VAPID_PRIVATE_KEY', PRIVATE);
    vi.stubEnv('VAPID_SUBJECT', 'https://tianxi.racing');
    vi.stubEnv('VAPID_PUBLIC_KEY', '');
    const config = vapidConfig();
    expect(config?.privateKey).toHaveLength(43);
    expect(base64ToUint8Array(config!.privateKey)).toHaveLength(32);
    expect(config?.publicKey).toHaveLength(87);
    expect(base64ToUint8Array(config!.publicKey)).toHaveLength(65);
  });

  it('fails closed for missing or malformed secret material', () => {
    vi.stubEnv('VAPID_PRIVATE_KEY', 'not-a-32-byte-key');
    vi.stubEnv('VAPID_SUBJECT', 'https://tianxi.racing');
    vi.stubEnv('VAPID_PUBLIC_KEY', 'configured-key-requires-base64url-private-key');
    expect(vapidConfig()).toBeNull();
    vi.stubEnv('VAPID_PRIVATE_KEY', PRIVATE);
    vi.stubEnv('VAPID_SUBJECT', '');
    expect(vapidConfig()).toBeNull();
  });
});
