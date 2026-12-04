import { describe, expect, it } from "vitest";
import { newMcpToken, parseBearer, sha256Hex } from "./site-search.server";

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
});
