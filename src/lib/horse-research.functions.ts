import { createServerFn } from "@tanstack/react-start";
import type { HorseResearchPayload } from "./racing-shapes";

export const getHorseResearch = createServerFn({ method: "GET" })
  .inputValidator((input: { horseId: string; raceId?: string | null }) => {
    if (!/^horse_[A-Za-z0-9]+$/.test(input?.horseId ?? "")) throw new Error("馬匹識別無效");
    const raceId = input.raceId ?? null;
    if (raceId && !/^race_\d{4}-\d{2}-\d{2}_(ST|HV)_\d+$/.test(raceId)) throw new Error("場次識別無效");
    return { horseId: input.horseId, raceId };
  })
  .handler(async ({ data }): Promise<HorseResearchPayload> => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "private, no-store");
    const { workerFetch, WORKER_BASE } = await import("./site-reader.server");
    const { viewerTier } = await import("./picks-entitlement.server");
    const { projectHorseResearch } = await import("./horse-research-projection");
    const { horseDisplayDto } = await import("./horse-name");
    const qs = new URLSearchParams({ limit: "30", contract: "research-v2" });
    if (data.raceId) qs.set("raceId", data.raceId);
    const [tier, res] = await Promise.all([
      viewerTier(),
      workerFetch(`${WORKER_BASE}/api/horses/${encodeURIComponent(data.horseId)}/research?${qs}`, { signal: AbortSignal.timeout(10_000) }),
    ]);
    if (!res.ok) throw new Error(`馬匹研究資料暫時未能讀取（${res.status}）`);
    const raw = horseDisplayDto((await res.json()) as HorseResearchPayload & { data?: HorseResearchPayload | null });
    const payload = raw && raw.data && typeof raw.data === "object" ? raw.data : raw;
    return JSON.parse(JSON.stringify(projectHorseResearch(payload, tier))) as HorseResearchPayload;
  });
