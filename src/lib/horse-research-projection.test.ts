import { describe, expect, it } from "vitest";
import { projectHorseResearch } from "./horse-research-projection";

const full = {
  elo: { latest: { rating: 1650 }, history: [{ rating: 1500 }, { rating: 1650 }] },
  researchSignals: [{ key: "a" }, { key: "b" }],
  recentForm: [{ sectionals: [{ s: 1 }, { s: 2 }] }, { sectionals: [{ s: 3 }] }],
  training: { trackwork: [{ d: 1 }], barrierTrials: [{ d: 2 }] },
  health: { injuries: [{ d: 3 }] },
  performance: { distance: [{ starts: 20, wins: 4 }] },
};

describe("projectHorseResearch", () => {
  it("訪客收唔到最新Elo、操練、傷患及完整分段", () => {
    const p = projectHorseResearch(full as any, "guest");
    expect(p.elo?.latest).toBeNull();
    expect(p.elo?.history).toHaveLength(1);
    expect(p.researchSignals).toHaveLength(1);
    expect(p.training?.trackwork).toEqual([]);
    expect(p.health?.injuries).toEqual([]);
    expect(p.recentForm?.[0]?.sectionals).toHaveLength(1);
    expect(p.recentForm?.[1]?.sectionals).toBeNull();
  });
  it("登入會員收到完整資料", () => {
    expect(projectHorseResearch(full as any, "registered")).toEqual(full);
  });
  it("訪客收唔到會員限定表現分組", () => {
    expect(projectHorseResearch(full as any, "guest").performance).toEqual({});
    expect(projectHorseResearch(full as any, "pro").performance).toEqual(full.performance);
  });
});
