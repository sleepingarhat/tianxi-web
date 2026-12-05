import { beforeEach, describe, expect, it, vi } from 'vitest';

const mock = vi.hoisted(() => ({ upsert: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: { from: (table: string) => table === 'telegram_alert_state' ? { upsert: mock.upsert } : null },
}));

import { outcomeStatus, writeJobTick } from './job-tick-writer.server';

beforeEach(() => { mock.upsert.mockReset(); mock.upsert.mockResolvedValue({ error: null }); });

describe('通知排程心跳', () => {
  it('safe skips still prove the schedule ran', async () => {
    const tick = await writeJobTick('horse-watch', outcomeStatus({ skipped: 'feed_unavailable' }), { skipped: true });
    expect(tick.status).toBe('ok');
    expect(mock.upsert).toHaveBeenCalledWith({ key: 'job_tick:horse-watch', value: tick });
  });

  it('failed runs write a fresh fail heartbeat', async () => {
    const tick = await writeJobTick('raceday-alerts', outcomeStatus({ ok: false }));
    expect(tick.status).toBe('fail');
    expect(mock.upsert).toHaveBeenCalledWith({ key: 'job_tick:raceday-alerts', value: tick });
  });
});
