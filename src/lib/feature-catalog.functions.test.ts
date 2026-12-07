import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { tierHas, type Tier } from "./tiers";

vi.mock("./tier.server", () => ({ requireTier: (min: Tier) => ({ min }) }));
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let minimum: Tier = "guest";
    const builder = {
      middleware: (items: Array<{ min: Tier }>) => {
        minimum = items[0]?.min ?? "guest";
        return builder;
      },
      handler: (handler: () => unknown) => async (input: { tier: Tier }) => {
        if (!tierHas(input.tier, minimum)) throw new Response("Forbidden", { status: 403 });
        return handler();
      },
    };
    return builder;
  },
}));

import { getFeatureCatalog } from "./feature-catalog.functions";
import { FEATURE_CATALOG, FEATURE_STATS } from "./feature-catalog.server";

const read = getFeatureCatalog as unknown as (input: { tier: Tier }) => Promise<unknown>;
beforeEach(() => vi.clearAllMocks());

describe("特徵目錄伺服器權限", () => {
  it("訪客不能直接取得目錄或重要度", async () => {
    await expect(read({ tier: "guest" })).rejects.toMatchObject({ status: 403 });
  });

  it("註冊會員及 Pro 可以讀完整目錄", async () => {
    await expect(read({ tier: "registered" })).resolves.toEqual({ rows: FEATURE_CATALOG, stats: FEATURE_STATS });
    await expect(read({ tier: "pro" })).resolves.toEqual({ rows: FEATURE_CATALOG, stats: FEATURE_STATS });
  });

  it("公開頁面同解釋模組不再靜態打包完整目錄", () => {
    for (const file of [
      "src/routes/engine.features.tsx",
      "src/components/tx/FeaturePickerSheet.tsx",
      "src/lib/why-picked.ts",
    ]) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toContain("FEATURE_CATALOG");
      expect(source).not.toContain("feature-catalog.server");
    }
  });
});
