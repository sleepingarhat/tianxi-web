import { beforeEach, describe, expect, it, vi } from "vitest";
import { tierHas, type Tier } from "./tiers";

const mocks = vi.hoisted(() => ({ listRaces: vi.fn(), buildFeatureRace: vi.fn() }));
vi.mock("./features.server", () => mocks);
vi.mock("./tier.server", () => ({ requireTier: (min: Tier) => ({ min }) }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let minimum: Tier = "guest";
    let validate: (data: unknown) => unknown = (data) => data;
    const builder = {
      middleware: (items: Array<{ min: Tier }>) => {
        minimum = items[0]?.min ?? "guest";
        return builder;
      },
      inputValidator: (validator: typeof validate) => {
        validate = validator;
        return builder;
      },
      handler: (handler: (input: { data: unknown; context: { tier: Tier } }) => unknown) =>
        async (input: { data: unknown; tier: Tier }) => {
          if (!tierHas(input.tier, minimum)) throw new Response("Forbidden", { status: 403 });
          return handler({ data: validate(input.data), context: { tier: input.tier } });
        },
    };
    return builder;
  },
}));

import { getFeatureRace, listFeatureRaces } from "./features.functions";
type Invoke = (input: { data: unknown; tier: Tier }) => Promise<unknown>;
const readDetail = getFeatureRace as unknown as Invoke;
const readList = listFeatureRaces as unknown as Invoke;
beforeEach(() => vi.clearAllMocks());

describe("完整特徵分數伺服器權限", () => {
  it.each(["guest", "registered"] as const)("%s 不可直接取得分數，即使查第一場", async (tier) => {
    await expect(readDetail({ data: { raceId: "upcoming:2026-12-05:ST:1" }, tier }))
      .rejects.toMatchObject({ status: 403 });
    expect(mocks.buildFeatureRace).not.toHaveBeenCalled();
  });
  it("一般會員保留賽事名單讀取且不計算分數", async () => {
    const race = { id: "race-1", date: "2026-12-05", venue: "ST", raceNumber: 1,
      distance: 1200, className: "第四班", going: null, course: "A" };
    const list = { races: [race], dates: ["2026-12-05"] };
    mocks.listRaces.mockResolvedValue({ ...list, scores: [80], races: [{ ...race,
      horses: [{ no: 1, stats: { draw: { score: 80 } } }], ranking: [1], sampleStarts: 10 }] });
    await expect(readList({ data: { date: "2026-12-05" }, tier: "registered" })).resolves.toEqual(list);
    expect(mocks.buildFeatureRace).not.toHaveBeenCalled();
  });
  it("Pro保留完整分數讀取", async () => {
    const result = { horses: [{ no: 1, stats: { draw: { score: 80 } } }] };
    mocks.buildFeatureRace.mockResolvedValue(result);
    await expect(readDetail({ data: { raceId: "race-1" }, tier: "pro" })).resolves.toEqual(result);
    expect(mocks.buildFeatureRace).toHaveBeenCalledWith("race-1");
  });
});