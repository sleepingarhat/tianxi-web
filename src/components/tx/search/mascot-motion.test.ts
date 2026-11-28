import { describe, expect, it } from "vitest";
import { FRONT_YAW, mascotYaw } from "./mascot-motion";

describe("mascot facing", () => {
  it("starts facing the camera in both modes", () => {
    expect(mascotYaw(0, false)).toBe(-Math.PI / 2);
    expect(mascotYaw(0, true)).toBe(-Math.PI / 2);
  });
  it("limits active movement to the front-facing 180 degree arc", () => {
    expect(mascotYaw(Math.PI / 2 / 0.8, true) - FRONT_YAW).toBe(Math.PI / 2);
    expect(mascotYaw(3 * Math.PI / 2 / 0.8, true) - FRONT_YAW).toBe(-Math.PI / 2);
    for (let t = 0; t < 1000; t += 0.1) {
      for (const active of [false, true]) {
        const offset = mascotYaw(t, active) - FRONT_YAW;
        expect(Math.abs(offset)).toBeLessThanOrEqual(Math.PI / 2);
      }
    }
  });
});