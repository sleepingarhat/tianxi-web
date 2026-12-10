import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/odds-ladder")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { runOddsLadder } = await import("@/lib/odds-ladder.server");
        try {
          const result = await runOddsLadder();
          const failed = "results" in result && result.results?.some((r) => r.action === "error");
          return Response.json(result, { status: failed ? 502 : 200 });
        } catch {
          return Response.json({ action: "error" }, { status: 502 });
        }
      },
    },
  },
});
