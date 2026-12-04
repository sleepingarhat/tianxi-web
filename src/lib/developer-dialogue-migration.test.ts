import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..", "..");
const journal = JSON.parse(readFileSync(join(root, "drizzle/migrations/meta/_journal.json"), "utf8")) as { entries: { idx: number; when: number; tag: string }[] };

describe("developer dialogue migration ordering", () => {
  it("keeps Pro tokens at 47 and dialogue at 48 without duplicates", () => {
    expect(journal.entries.find((e) => e.idx === 47)?.tag).toBe("0047_pro_mcp_tokens");
    expect(journal.entries.find((e) => e.idx === 48)?.tag).toBe("0048_developer_dialogue");
    expect(new Set(journal.entries.map((e) => e.idx)).size).toBe(journal.entries.length);
    expect(new Set(journal.entries.map((e) => e.when)).size).toBe(journal.entries.length);
    expect(existsSync(join(root, "drizzle/migrations/0047_developer_dialogue.sql"))).toBe(false);
  });
});
