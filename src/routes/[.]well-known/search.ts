import { createFileRoute } from "@tanstack/react-router";
import { normalizeQuery, queryFromBody, runAgentSearch } from "@/lib/agent-search";

export const Route = createFileRoute("/.well-known/search")({
  server: { handlers: { ANY: async ({ request }) => {
    const m = request.method.toUpperCase();
    const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const { searchUpstream } = await import("@/lib/site-search.server");
    if (m === "GET" || m === "HEAD") return runAgentSearch(normalizeQuery(new URL(request.url).searchParams.get("q")), ip, searchUpstream);
    if (m === "QUERY" || m === "POST")
      return runAgentSearch(queryFromBody(await request.text(), request.headers.get("content-type") ?? ""), ip, searchUpstream);
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, QUERY" } });
  } } },
});
