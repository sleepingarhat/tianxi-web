// 馬匹研究檔案按會籍投影：伺服器先剪走未有權睇嘅欄位，再交畀瀏覽器。
import type { HorseResearchPayload } from "./racing-shapes";
import type { Tier } from "./tiers";

/** 訪客只收到頁面預覽需要嘅最少資料；登入會員收到完整研究檔案。 */
export function projectHorseResearch(payload: HorseResearchPayload, tier: Tier): HorseResearchPayload {
  if (tier === "registered" || tier === "pro") return payload;
  const elo = payload.elo ?? null;
  const first = elo?.history?.slice(0, 1) ?? [];
  const forms = Array.isArray(payload.recentForm) ? payload.recentForm : [];
  return {
    ...payload,
    elo: elo ? { latest: null, history: first } : null,
    researchSignals: Array.isArray(payload.researchSignals) ? payload.researchSignals.slice(0, 1) : [],
    recentForm: forms.map((f, i) => ({ ...f, sectionals: i === 0 && Array.isArray(f.sectionals) ? f.sectionals.slice(0, 1) : null }) as typeof f),
    training: { trackwork: [], barrierTrials: [] },
    health: { injuries: [] },
    performance: {},
  };
}
