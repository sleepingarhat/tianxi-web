import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
import { outcomeStatus, writeJobTick } from '@/lib/job-tick-writer.server';

export const Route = createFileRoute('/api/public/jobs/horse-watch')({
  server: { handlers: { POST: async ({ request }) => {
    const denied = await authenticateCronRequest(request);
    if (denied) return denied;
    try {
      const { runHorseWatchJob } = await import('@/lib/horse-watch-job.server');
      const result = await runHorseWatchJob();
      const jobTick = await writeJobTick('horse-watch', outcomeStatus(result));
      return Response.json({ ...result, jobTick });
    } catch {
      const jobTick = await writeJobTick('horse-watch', 'fail');
      return Response.json({ ok: false, error: 'horse-watch-failed', jobTick }, { status: 502 });
    }
  } } },
});
