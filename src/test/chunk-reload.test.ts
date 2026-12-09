import { describe, it, expect } from "vitest";
import { isChunkLoadError } from "@/lib/chunk-reload";
describe("isChunkLoadError", () => {
  it("認得 Safari 舊版本程式檔失敗", () => { expect(isChunkLoadError(new TypeError("Importing a module script failed."))).toBe(true); });
  it("一般錯誤唔會觸發重載", () => { expect(isChunkLoadError(new Error("Unauthorized"))).toBe(false); });
});
