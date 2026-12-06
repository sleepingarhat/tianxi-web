import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
export const Route = createFileRoute('/api/public/jobs/notify-events')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        try {
          const { runNotifyEventsJob } = await import('@/lib/notify-events-job.server');
          let dialogue: unknown = null;
          try {
            const { deliverDialogueNotifications } = await import('@/lib/dialogue-notify.server');
            dialogue = await deliverDialogueNotifications();
          } catch {
            dialogue = { error: 'dialogue-notify-failed' };
          }
          return Response.json({ ...(await runNotifyEventsJob()), dialogue });
        } catch {
          return Response.json({ ok: false, error: 'notify-events-failed' }, { status: 502 });
        }
      },
    },
  },
});
