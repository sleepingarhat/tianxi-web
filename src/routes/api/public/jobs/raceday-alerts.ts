import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
import { outcomeStatus, writeJobTick } from '@/lib/job-tick-writer.server';

export const Route = createFileRoute('/api/public/jobs/raceday-alerts')({
  server: { handlers: { POST: async ({ request }) => {
    const denied = await authenticateCronRequest(request);
    if (denied) return denied;
    try {
      const { runRacedayAlerts } = await import('@/lib/raceday-alerts.server');
      const result = await runRacedayAlerts();
      const jobTick = await writeJobTick('raceday-alerts', outcomeStatus(result));
      return Response.json({ ...result, jobTick });
    } catch {
      const jobTick = await writeJobTick('raceday-alerts', 'fail');
      return Response.json({ ok: false, skipped: 'unavailable', error: 'raceday-alerts-failed', jobTick }, { status: 502 });
    }
  } } },
});
