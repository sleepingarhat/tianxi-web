import { describe, expect, it } from "vitest";
import { projectCoverageAudit, projectHitRate } from "./hit-rate-projection";

const race2 = {
  raceNumber: 2,
  originalTop4: [8, 13, 6, 2],
  predictedTop4: [{ horseNumber: 8 }, { horseNumber: 13 }, { horseNumber: 6 }, { horseNumber: 2 }],
  actualTop4: [{ horseNumber: 8, hit: true }, { horseNumber: 13, hit: true }],
};

describe("非 Pro 對帳投影", () => {
  it.each(["guest", "registered"] as const)("%s 喺第1場缺失時唔會取得第2場原注", (tier) => {
    const out = projectHitRate({ races: [race2] }, tier);
    expect(out.races[0]).toMatchObject({ redacted: true });
    expect(out.races[0]).not.toHaveProperty("originalTop4");
    expect(out.races[0]).not.toHaveProperty("predictedTop4");
    expect(out.races[0]?.actualTop4[0]).not.toHaveProperty("hit");
  });

  it("Pro 保留完整原注", () => {
    expect(projectHitRate({ races: [race2] }, "pro").races[0]?.predictedTop4).toHaveLength(4);
  });

  it.each(["guest", "registered"] as const)("%s 覆蓋審計只有真正第1場可見", (tier) => {
    const out = projectCoverageAudit({ meetings: [{ races: [race2] }] }, tier);
    expect(out.meetings[0]?.races[0]).toMatchObject({ redacted: true });
    expect(out.meetings[0]?.races[0]).not.toHaveProperty("originalTop4");
    expect(out.meetings[0]?.races[0]).not.toHaveProperty("predictedTop4");
  });
});
