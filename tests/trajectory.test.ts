import { describe, expect, it } from "vitest";
import { Trajectory } from "../src/flight/trajectory";
import { lerpAngle, wrapAngle, smoothstep } from "../src/flight/math";

const square = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 },
];

describe("Trajectory", () => {
  const path = new Trajectory(square);

  it("starts and ends on the first and last control points", () => {
    expect(path.pointAt(0)).toEqual({ x: 0, y: 0 });
    const end = path.pointAt(1);
    expect(end.x).toBeCloseTo(0, 6);
    expect(end.y).toBeCloseTo(100, 6);
  });

  it("passes through every control point at sAtControl", () => {
    square.forEach((cp, i) => {
      const p = path.pointAt(path.sAtControl(i));
      expect(Math.hypot(p.x - cp.x, p.y - cp.y)).toBeLessThan(1e-6);
    });
  });

  it("control progress values increase from 0 to 1", () => {
    const values = square.map((_, i) => path.sAtControl(i));
    expect(values[0]).toBe(0);
    expect(values[values.length - 1]).toBeCloseTo(1, 9);
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThan(values[i - 1]);
  });

  it("moves at constant speed in s (arc-length parameterized)", () => {
    const n = 200;
    const step = path.length / n;
    for (let i = 1; i <= n; i++) {
      const a = path.pointAt((i - 1) / n);
      const b = path.pointAt(i / n);
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      // chord can be a bit shorter than arc on curves, never longer
      expect(d).toBeLessThanOrEqual(step + 1e-6);
      expect(d).toBeGreaterThan(step * 0.9);
    }
  });

  it("clamps progress outside [0, 1]", () => {
    expect(path.pointAt(-1)).toEqual(path.pointAt(0));
    expect(path.pointAt(2)).toEqual(path.pointAt(1));
  });

  it("returns unit tangents that follow the direction of travel", () => {
    for (let s = 0; s <= 1; s += 0.05) {
      const t = path.tangentAt(s);
      expect(Math.hypot(t.x, t.y)).toBeCloseTo(1, 6);
    }
    expect(path.tangentAt(0.02).x).toBeGreaterThan(0.9); // first leg heads +x
    expect(path.tangentAt(0.98).x).toBeLessThan(-0.9); // last leg heads -x
  });

  it("slices include both ends", () => {
    const pts = path.slice(0.25, 0.5);
    expect(pts[0]).toEqual(path.pointAt(0.25));
    expect(pts[pts.length - 1]).toEqual(path.pointAt(0.5));
  });

  it("rejects a path with fewer than two points", () => {
    expect(() => new Trajectory([{ x: 0, y: 0 }])).toThrow();
  });
});

describe("math helpers", () => {
  it("wraps angles into (-PI, PI]", () => {
    expect(wrapAngle(3 * Math.PI)).toBeCloseTo(Math.PI);
    expect(wrapAngle(-3 * Math.PI)).toBeCloseTo(Math.PI);
    expect(wrapAngle(0.5)).toBeCloseTo(0.5);
  });

  it("interpolates angles along the short arc", () => {
    // 170° to -170° should pass through 180°, not 0°
    const mid = lerpAngle((170 * Math.PI) / 180, (-170 * Math.PI) / 180, 0.5);
    expect(Math.abs(wrapAngle(mid))).toBeCloseTo(Math.PI, 6);
  });

  it("smoothstep is 0 below, 1 above, 0.5 at the middle", () => {
    expect(smoothstep(0, 1, -1)).toBe(0);
    expect(smoothstep(0, 1, 2)).toBe(1);
    expect(smoothstep(0, 1, 0.5)).toBeCloseTo(0.5);
  });
});
