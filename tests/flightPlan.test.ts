import { describe, expect, it } from "vitest";
import {
  EVENTS,
  PATH,
  armsClosed,
  attitude,
  engines,
  formatClock,
  plasma,
  separation,
  telemetry,
  trajectory,
} from "../src/flight/flightPlan";

describe("flight plan", () => {
  it("events happen in flight order", () => {
    const order = Object.values(EVENTS);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
  });

  it("launches from and returns to the tower (x = 0)", () => {
    expect(trajectory.pointAt(0).x).toBeCloseTo(0);
    expect(trajectory.pointAt(1).x).toBeCloseTo(0);
    expect(PATH[PATH.length - 1].y).toBeLessThan(PATH[1].y);
  });

  it("stands straight up on the pad and arrives straight down at the catch", () => {
    expect(Math.abs(trajectory.headingAt(0) - Math.PI / 2)).toBeLessThan(0.01);
    expect(Math.abs(trajectory.headingAt(1) + Math.PI / 2)).toBeLessThan(0.01);
    // no sideways drift while the ship is still beside the tower
    const clear = trajectory.sAtControl(1);
    for (let s = 0; s <= clear; s += clear / 20) expect(Math.abs(trajectory.pointAt(s).x)).toBeLessThan(0.5);
  });

  it("engines are off on the pad and during coast, on during ascent and landing", () => {
    expect(engines(0)).toEqual({ booster: 0, ship: 0 });
    expect(engines((EVENTS.liftoff + EVENTS.maxQ) / 2).booster).toBe(1);
    expect(engines((EVENTS.staging + EVENTS.seco) / 2).ship).toBe(1);
    expect(engines(EVENTS.coast).ship).toBe(0);
    expect(engines(EVENTS.deorbit).ship).toBe(1);
    expect(engines((EVENTS.flipEnd + 1) / 2).ship).toBeGreaterThan(0.9);
    expect(engines(1).ship).toBe(0); // shut down once caught
  });

  it("the booster separates at hot staging and is gone soon after", () => {
    expect(separation(EVENTS.staging - 0.001)).toBe(0);
    expect(separation(EVENTS.staging + 0.1)).toBe(1);
  });

  it("plasma only glows during entry", () => {
    expect(plasma(EVENTS.orbit)).toBe(0);
    expect(plasma(EVENTS.peakHeating)).toBeGreaterThan(0.95);
    expect(plasma(EVENTS.flipEnd)).toBe(0);
  });

  it("arms are open until the very end and closed at the catch", () => {
    expect(armsClosed(0)).toBe(0);
    expect(armsClosed(EVENTS.flipEnd)).toBe(0);
    expect(armsClosed(1)).toBe(1);
  });

  it("flies prograde on ascent, retrograde at the deorbit burn, upright at the catch", () => {
    const s1 = (EVENTS.maxQ + EVENTS.staging) / 2;
    expect(attitude(s1, 1.0)).toBeCloseTo(1.0);
    expect(Math.cos(attitude(EVENTS.deorbit, 0) - Math.PI)).toBeCloseTo(1);
    expect(attitude(1, trajectory.headingAt(1))).toBeCloseTo(Math.PI / 2, 5);
  });

  it("telemetry starts at zero, climbs, and the clock never runs backwards", () => {
    expect(telemetry(0)).toMatchObject({ clock: 0, altitudeKm: 0, speedKmh: 0, phase: "Pre-launch" });
    expect(telemetry(EVENTS.orbit).altitudeKm).toBeGreaterThan(150);
    let prev = -1;
    for (let s = 0; s <= 1; s += 0.01) {
      const c = telemetry(s).clock;
      expect(c).toBeGreaterThanOrEqual(prev);
      prev = c;
    }
    expect(telemetry(1).phase).toBe("Catch");
  });

  it("formats the mission clock", () => {
    expect(formatClock(0)).toBe("T+00:00:00");
    expect(formatClock(3842.7)).toBe("T+01:04:02");
  });
});
