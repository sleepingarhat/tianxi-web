import { describe, expect, it } from "vitest";
import { searchPanelPosition } from "./search-bubble-position";

describe("拖動吉祥物後搜尋控制仍可見", () => {
  it("拖近手機上方時搜尋框改在下方，唔再超出頂部", () => {
    const position = searchPanelPosition({ left: 8, top: 220, width: 80, height: 80 }, { width: 390, height: 844, offsetTop: 0, offsetLeft: 0 });
    expect(position.top).toBeGreaterThanOrEqual(8);
    expect(position.top + position.maxHeight).toBeLessThanOrEqual(836);
  });
  it.each([320, 390, 1280])("%s 闊度拖到左右兩邊都唔會遮走搜尋框", width => {
    for (const left of [4, width - 84]) {
      const position = searchPanelPosition({ left, top: 700, width: 80, height: 80 }, { width, height: 844, offsetTop: 0, offsetLeft: 0 });
      expect(position.left).toBeGreaterThanOrEqual(8);
      expect(position.left + position.width).toBeLessThanOrEqual(width - 8);
    }
  });
  it("鍵盤縮窄可視範圍時仍可關閉及搜尋", () => {
    const position = searchPanelPosition({ left: 300, top: 600, width: 80, height: 80 }, { width: 390, height: 360, offsetTop: 180, offsetLeft: 0 });
    expect(position.top).toBeGreaterThanOrEqual(188);
    expect(position.top + position.maxHeight).toBeLessThanOrEqual(532);
  });
});