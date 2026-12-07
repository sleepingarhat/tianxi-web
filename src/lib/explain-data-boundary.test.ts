import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXPLAIN_DATES } from "./explain-data";

describe("歷史解釋公開資料邊界", () => {
  it("日期清單唔再將完整歷史四揀 JSON 打包入公開頁面", () => {
    const source = readFileSync("src/lib/explain-data.ts", "utf8");
    expect(source).not.toContain("latest-meetings.json");
    expect(source).not.toContain("EXPLAIN_MEETINGS");
    expect(EXPLAIN_DATES).toEqual(["2026-09-16", "2026-09-13", "2026-09-09", "2026-09-06"]);
  });

  it("原歷史證據檔保留，唔係刪改凍結資料", () => {
    const original = JSON.parse(readFileSync("src/data/explain/latest-meetings.json", "utf8")) as { meetings: unknown[] };
    expect(original.meetings).toHaveLength(4);
  });
});
