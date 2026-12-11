import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { PUBLIC_METRICS, ENGINE_LABEL, COMPLIANCE_NOTICE } from "@/lib/public-metrics";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : /\.(tsx?|json)$/.test(n) && !n.includes(".test.") ? [p] : []; });
}

describe("public number policy", () => {
  it("uses the agreed official figures", () => {
    expect(PUBLIC_METRICS.tianxiTop4Avg).toBe(1.89);
    expect(PUBLIC_METRICS.t90FavouriteAvg).toBe(2.17);
    expect(PUBLIC_METRICS.closingFavouriteAvg).toBe(2.231);
    expect(PUBLIC_METRICS.t90Sample).toMatchObject({ races: 53, meetings: 7 });
    expect(ENGINE_LABEL).toBe("TX-Oracle v3");
  });
  it("compliance notice carries hotline and HKJC disclaimer", () => {
    expect(COMPLIANCE_NOTICE).toContain("1834 633");
    expect(COMPLIANCE_NOTICE).toContain("18 歲");
    expect(COMPLIANCE_NOTICE).toContain("與香港賽馬會無關聯");
  });
  it("no page or component cites 2.31 or v3.2", () => {
    const hits = [...files("src/routes"), ...files("src/components"), ...files("src/data")]
      .filter((f) => !f.endsWith("dev-log.tsx"))
      .filter((f) => /(?<![\d.])2\.31(?!\d)|v3\.2/.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });
});
