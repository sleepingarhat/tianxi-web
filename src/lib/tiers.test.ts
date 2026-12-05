import { describe, expect, it } from "vitest";
import { FEATURE_TIERS, tierHas } from "./tiers";
describe("會員分級權限", () => {
  it("遊客不可讀會員資料", () => expect(tierHas("guest","registered")).toBe(false));
  it("免費會員不可讀Pro資料", () => expect(tierHas("registered","pro")).toBe(false));
  it("Pro可讀會員資料", () => expect(tierHas("pro","registered")).toBe(true));
  it("一般會員可看賽事名單但不可看完整特徵分數及排序", () => {
    expect(tierHas("registered", FEATURE_TIERS["features.table"])).toBe(true);
    expect(tierHas("registered", FEATURE_TIERS["features.scores"])).toBe(false);
  });
  it("Pro可看完整特徵分數及排序", () => {
    expect(FEATURE_TIERS["features.scores"]).toBe("pro");
    expect(tierHas("pro", FEATURE_TIERS["features.scores"])).toBe(true);
  });
});