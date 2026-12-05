import { describe, expect, it } from "vitest";
import { newMcpToken, parseBearer, parseSearchHits, sha256Hex } from "./site-search.server";

describe("Pro MCP token", () => {
  it("accepts only well-formed bearer tokens", () => {
    const t = newMcpToken();
    expect(parseBearer(`Bearer ${t}`)).toBe(t);
    expect(parseBearer(t)).toBeNull();
    expect(parseBearer("Bearer txmcp_abc")).toBeNull();
    expect(parseBearer(null)).toBeNull();
  });
  it("hashes deterministically and tokens are unique", async () => {
    expect(await sha256Hex("a")).toBe(await sha256Hex("a"));
    expect(newMcpToken()).not.toBe(newMcpToken());
  });

  it("parses authenticated AI Search data and only retains Tianxi links", () => {
    expect(parseSearchHits({ success: true, result: { data: [
      { filename: "https://tianxi.racing/dev-log", score: 0.9, content: [{ type: "text", text: "凍結說明" }] },
      { filename: "https://example.com/unsafe", score: 0.8, content: [{ type: "text", text: "外部" }] },
    ] } })).toEqual([
      { text: "凍結說明", url: "https://tianxi.racing/dev-log", score: 0.9 },
      { text: "外部", url: null, score: 0.8 },
    ]);
  });

  it("fails closed when the protected provider reports an error", () => {
    expect(() => parseSearchHits({ success: false, errors: [{ message: "denied" }] })).toThrow("denied");
  });
});
