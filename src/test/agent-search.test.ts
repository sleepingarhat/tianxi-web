import { describe, expect, it } from "vitest";
import { AGENT_SEARCH_LIMIT, allowRequest, hitsToMarkdown, normalizeQuery, queryFromBody, runAgentSearch } from "@/lib/agent-search";

describe("agent search", () => {
  it("trims and caps query at 8000", () => {
    expect(normalizeQuery("  hi  ")).toBe("hi");
    expect(normalizeQuery("a".repeat(9000)).length).toBe(8000);
  });
  it("reads JSON and text bodies", () => {
    expect(queryFromBody('{"q":" 會員 "}', "application/json")).toBe("會員");
    expect(queryFromBody(" 會員 ", "text/plain")).toBe("會員");
  });
  it("formats hits and empty results", () => {
    expect(hitsToMarkdown([])).toBe("No results found.");
    expect(hitsToMarkdown([{ score: 0.5, text: "x", url: "https://tianxi.racing/a" }])).toBe("## (score: 0.5)\n\nx\n\nSource: https://tianxi.racing/a");
  });
  it("returns 503 with Retry-After on upstream failure", async () => {
    const r = await runAgentSearch("q", "1.1.1.1", async () => { throw new Error("x"); });
    expect(r.status).toBe(503);
    expect(r.headers.get("Retry-After")).toBe("30");
  });
  it("limits each IP per window", () => {
    const t = 1_000_000;
    for (let i = 0; i < AGENT_SEARCH_LIMIT.max; i++) expect(allowRequest("9.9.9.9", t)).toBe(true);
    expect(allowRequest("9.9.9.9", t)).toBe(false);
    expect(allowRequest("8.8.8.8", t)).toBe(true);
    expect(allowRequest("9.9.9.9", t + AGENT_SEARCH_LIMIT.windowMs + 1)).toBe(true);
  });
});
