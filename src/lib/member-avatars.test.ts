import { describe, expect, it } from "vitest";
import { MEMBER_AVATARS, validDisplayName } from "./member-avatars";

describe("member profile rules", () => {
  it("offers 6 male and 6 female avatars", () => {
    expect(MEMBER_AVATARS.filter((a) => a.style === "male")).toHaveLength(6);
    expect(MEMBER_AVATARS.filter((a) => a.style === "female")).toHaveLength(6);
  });
  it("accepts 1–20 chars without @", () => {
    expect(validDisplayName("  Imronsiu ")).toBe("Imronsiu");
    expect(validDisplayName("")).toBeNull();
    expect(validDisplayName("a@b")).toBeNull();
    expect(validDisplayName("x".repeat(21))).toBeNull();
  });
});
