import { jobTickKey, makeJobTick, type JobTickPayload } from './job-ticks';

/** Always record that the scheduled invocation ran, including safe skips and failures. */
export async function writeJobTick(
  job: string,
  status: JobTickPayload['status'],
  meta: JobTickPayload['meta'] = {},
): Promise<JobTickPayload> {
  const tick = makeJobTick(job, status, meta);
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const saved = await supabaseAdmin.from('telegram_alert_state').upsert({ key: jobTickKey(job), value: tick });
  if (saved.error) console.error(`job-tick-write:${job}`, saved.error);
  return tick;
}

export function outcomeStatus(result: unknown): JobTickPayload['status'] {
  return !!result && typeof result === 'object' && 'ok' in result && result.ok === false ? 'fail' : 'ok';
}
