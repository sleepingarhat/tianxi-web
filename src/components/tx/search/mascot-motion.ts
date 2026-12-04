// This model faces +X; -90° turns its face towards the +Z camera.
export const FRONT_YAW = -Math.PI / 2;
export const MAX_YAW_OFFSET = Math.PI / 2;

export function mascotYaw(seconds: number, active: boolean): number {
  const amplitude = active ? MAX_YAW_OFFSET : 0.35;
  return FRONT_YAW + Math.sin(seconds * 0.8) * amplitude;
}