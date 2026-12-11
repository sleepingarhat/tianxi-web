import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { HomePicksLink } from "@/components/tx/HomePicksLink";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) =>
    createElement("a", { ...props, href: to }, children),
}));

describe("homepage picks entry follows resolved authentication", () => {
  it("sends guests to the public demo race", () => {
    const html = renderToStaticMarkup(createElement(HomePicksLink, { signedIn: false }));
    expect(html).toContain('href="/today"');
    expect(html).not.toContain('href="/predictor"');
  });
  it("sends every signed-in member to predictor, without a guest entry", () => {
    const html = renderToStaticMarkup(createElement(HomePicksLink, { signedIn: true }));
    expect(html).toContain('href="/predictor"');
    expect(html).not.toContain('href="/today"');
    expect(html).not.toContain("免登記");
  });
  it("renders no guest entry while authentication is unresolved (including SSR)", () => {
    expect(renderToStaticMarkup(createElement(HomePicksLink, { signedIn: null }))).toBe("");
  });
});