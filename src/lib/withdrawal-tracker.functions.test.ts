import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ tier: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      inputValidator: () => builder,
      handler: (handler: unknown) => handler,
    };
    return builder;
  },
}));
vi.mock("./picks-entitlement.server", () => ({ viewerTier: () => mocks.tier() }));
vi.mock("./hkjc-changes.server", () => ({
  readLatestHkjcChanges: async () => ({
    source_url: "https://example.test/changes",
    sha256: "abc",
    fetched_at: "2026-12-01T00:00:00Z",
    changes: [{ kind: "scratched", raceNumber: 2, horseNumber: 8, horseName: "馬八", announcedAtIso: "2026-12-01T01:00:00Z" }],
  }),
}));

const metricInput = {
  original: [8, 13, 6, 2],
  actualTop4: [8, 13, 7, 6],
  status: "valid",
  hasWithdrawal: false,
  postLockJockeyChange: false,
};
vi.mock("./frozen-racing.server", () => ({
  readFrozenRacing: async () => ({
    snapshot: { sha256: "frozen-sha" },
    lockAt: "2026-12-01T03:00:00Z",
    races: [1, 2].map((raceNumber) => ({
      raceNumber,
      metricInput,
      picks: [{ horseNumber: 8, nameCh: "馬八", horseId: "horse_H8", rank: 2 }],
      officialMetric: { eligible: true, originalHits: raceNumber },
    })),
  }),
}));

import { getWithdrawalTracker } from "./withdrawal-tracker.functions";
const read = getWithdrawalTracker as unknown as (input: { data: { date: string } }) => Promise<any>;
beforeEach(() => vi.clearAllMocks());

describe("退出馬追蹤模型欄位權限", () => {
  it.each(["guest", "registered"] as const)("%s 只計第1場，唔見第2場原排名及命中", async (tier) => {
    mocks.tier.mockResolvedValue(tier);
    const out = await read({ data: { date: "2026-12-01" } });
    expect(out.summary).toMatchObject({ races: 1, originalHits: 3 });
    expect(out.withdrawals[0]).toMatchObject({ horseName: "馬八", originalRank: null, originalHits: null, metricEligible: false });
  });

  it("Pro 可以核對第2場原排名及命中", async () => {
    mocks.tier.mockResolvedValue("pro");
    const out = await read({ data: { date: "2026-12-01" } });
    expect(out.summary).toMatchObject({ races: 2, originalHits: 6 });
    expect(out.withdrawals[0]).toMatchObject({ horseName: "馬八", originalRank: 2, originalHits: 2, metricEligible: true });
  });
});
