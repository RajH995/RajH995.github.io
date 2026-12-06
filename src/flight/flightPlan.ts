import { clamp, lerp, lerpAngle, pulse, smoothstep, type Vec2 } from "./math";
import { Trajectory } from "./trajectory";

/**
 * The flight: launch from the tower, climb to orbit, coast over the top of a
 * loop, fall back through reentry, flip, and get caught by the same tower.
 *
 * Units are metres in a stylized world (the tower is life-size; altitudes in
 * space are compressed so the whole loop fits on screen). The HUD shows
 * realistic-looking telemetry from TELEMETRY instead.
 */
export const PATH: Vec2[] = [
  { x: 0, y: 109 }, //  0 on the pad (ship centre while stacked)
  { x: 0, y: 260 }, //  1 guide point: keeps the climb out of the tower vertical
  { x: 0, y: 420 }, //  2 clear of the tower
  { x: 160, y: 1350 }, //  3 pitch-over
  { x: 900, y: 2750 }, //  4
  { x: 2200, y: 4200 }, //  5 max-Q
  { x: 4000, y: 5600 }, //  6 hot staging
  { x: 6300, y: 6800 }, //  7
  { x: 8500, y: 7900 }, //  8 engine cutoff, orbit
  { x: 9900, y: 9300 }, //  9
  { x: 9300, y: 10800 }, // 10 coast
  { x: 7000, y: 11600 }, // 11
  { x: 3500, y: 11800 }, // 12 on orbit
  { x: 0, y: 11400 }, // 13
  { x: -3000, y: 10300 }, // 14 deorbit burn
  { x: -5000, y: 8600 }, // 15 entry interface
  { x: -5900, y: 6400 }, // 16 peak heating
  { x: -5400, y: 4200 }, // 17
  { x: -4000, y: 2500 }, // 18 end of entry
  { x: -2300, y: 1300 }, // 19 belly flop
  { x: -900, y: 650 }, // 20 flip starts
  { x: -150, y: 420 }, // 21 upright, landing burn
  { x: 0, y: 250 }, // 22
  { x: 0, y: 175 }, // 23 guide point: straight down into the arms
  { x: 0, y: 104 }, // 24 caught
];

export const trajectory = new Trajectory(PATH);

/** Progress values for each named moment in the flight. */
const S = (i: number) => trajectory.sAtControl(i);
export const EVENTS = {
  pad: 0,
  liftoff: S(2),
  maxQ: S(5),
  staging: S(6),
  seco: S(8),
  coast: S(10),
  orbit: S(12),
  deorbit: S(14),
  entryStart: S(15),
  peakHeating: S(16),
  entryEnd: S(18),
  bellyFlop: S(19),
  flipStart: S(20),
  flipEnd: S(21),
  catch: 1,
} as const;

export type EventName = keyof typeof EVENTS;

export const TOWER = {
  x: -25, // centre of the lattice
  width: 18,
  height: 146,
  armY: 118,
  armReach: 16, // arms end this far right of x = 0
  mountHeight: 12,
} as const;

export const VEHICLE = {
  shipLength: 52,
  boosterLength: 71,
  width: 9,
} as const;

/** Engine throttle for the stack (booster) and the ship, 0..1. */
export function engines(s: number): { booster: number; ship: number } {
  const e = EVENTS;
  const booster = s > 0.0004 && s < e.staging ? smoothstep(0.0004, 0.004, s) : 0;
  const ascent = s >= e.staging ? 1 - smoothstep(e.seco - 0.004, e.seco, s) : 0;
  const deorbit = pulse(e.deorbit - 0.014, e.deorbit - 0.01, e.deorbit + 0.01, e.deorbit + 0.014, s);
  const landing = pulse(e.flipStart + 0.004, e.flipStart + 0.01, 0.996, 0.9995, s);
  return { booster, ship: Math.max(ascent, deorbit, landing) };
}

/** Booster separation state: 0 attached, then 0..1 as it falls away, 1 gone. */
export function separation(s: number): number {
  if (s < EVENTS.staging) return 0;
  return clamp((s - EVENTS.staging) / 0.05);
}

/** Bright ring of the hot-staging vent, 0..1. */
export function stagingFlash(s: number): number {
  return pulse(EVENTS.staging, EVENTS.staging + 0.002, EVENTS.staging + 0.006, EVENTS.staging + 0.014, s);
}

/** Reentry plasma intensity, 0..1. */
export function plasma(s: number): number {
  return pulse(EVENTS.entryStart, EVENTS.peakHeating, EVENTS.peakHeating + 0.01, EVENTS.entryEnd, s);
}

/** Tower arms: 0 open, 1 closed on the ship. */
export function armsClosed(s: number): number {
  return smoothstep(0.992, 0.9995, s);
}

/**
 * Which way the nose points (world angle). The ship flies prograde on ascent,
 * turns retrograde for the deorbit burn, falls belly-first through reentry,
 * then flips upright for the landing burn.
 */
export function attitude(s: number, heading: number): number {
  const e = EVENTS;
  const retro = heading + Math.PI;
  const travelLeft = Math.cos(heading) < 0;
  const belly = travelLeft ? Math.PI - 0.2 : 0.2;
  const upright = Math.PI / 2;

  if (s < e.deorbit - 0.04) return heading;
  if (s < e.deorbit - 0.016) return lerpAngle(heading, retro, smoothstep(e.deorbit - 0.04, e.deorbit - 0.016, s));
  if (s < e.deorbit + 0.012) return retro;
  if (s < e.flipStart) return lerpAngle(retro, belly, smoothstep(e.deorbit + 0.012, e.deorbit + 0.05, s));
  return lerpAngle(belly, upright, smoothstep(e.flipStart, e.flipEnd, s));
}

/** HUD telemetry keyframes at control points: mission clock (s), altitude (km), speed (km/h). */
const TELEMETRY: { at: number; t: number; alt: number; vel: number }[] = [
  { at: 0, t: 0, alt: 0, vel: 0 },
  { at: 2, t: 9, alt: 0.4, vel: 120 },
  { at: 5, t: 62, alt: 12.1, vel: 1610 },
  { at: 6, t: 162, alt: 68, vel: 5580 },
  { at: 8, t: 515, alt: 151, vel: 26480 },
  { at: 10, t: 1500, alt: 191, vel: 26900 },
  { at: 12, t: 2400, alt: 199, vel: 26950 },
  { at: 14, t: 2900, alt: 186, vel: 26820 },
  { at: 16, t: 3310, alt: 79, vel: 24100 },
  { at: 18, t: 3560, alt: 31, vel: 6020 },
  { at: 19, t: 3700, alt: 12, vel: 1090 },
  { at: 20, t: 3770, alt: 3.1, vel: 330 },
  { at: 21, t: 3800, alt: 0.6, vel: 240 },
  { at: 24, t: 3842, alt: 0.1, vel: 0 },
];

export interface Telemetry {
  clock: number;
  altitudeKm: number;
  speedKmh: number;
  phase: string;
}

const PHASES: { from: number; label: string }[] = [
  { from: 0, label: "Pre-launch" },
  { from: 0.0004, label: "Liftoff" },
  { from: EVENTS.liftoff + 0.01, label: "Ascent" },
  { from: EVENTS.maxQ - 0.012, label: "Max-Q" },
  { from: EVENTS.maxQ + 0.015, label: "Ascent" },
  { from: EVENTS.staging - 0.004, label: "Hot staging" },
  { from: EVENTS.staging + 0.02, label: "Ship burn" },
  { from: EVENTS.seco - 0.004, label: "Engine cutoff" },
  { from: EVENTS.seco + 0.02, label: "Coast" },
  { from: EVENTS.orbit - 0.02, label: "On orbit" },
  { from: EVENTS.deorbit - 0.016, label: "Deorbit burn" },
  { from: EVENTS.entryStart, label: "Entry" },
  { from: EVENTS.peakHeating - 0.02, label: "Peak heating" },
  { from: EVENTS.entryEnd, label: "Belly flop" },
  { from: EVENTS.flipStart, label: "Flip" },
  { from: EVENTS.flipStart + 0.01, label: "Landing burn" },
  { from: 0.997, label: "Catch" },
];

export function phaseAt(s: number): string {
  let label = PHASES[0].label;
  for (const p of PHASES) if (s >= p.from) label = p.label;
  return label;
}

export function telemetry(s: number): Telemetry {
  const keys = TELEMETRY.map((k) => ({ ...k, s: S(k.at) }));
  let i = 0;
  while (i < keys.length - 2 && s > keys[i + 1].s) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const t = b.s > a.s ? clamp((s - a.s) / (b.s - a.s)) : 0;
  return {
    clock: lerp(a.t, b.t, t),
    altitudeKm: lerp(a.alt, b.alt, t),
    speedKmh: lerp(a.vel, b.vel, t),
    phase: phaseAt(s),
  };
}

export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `T+${pad(h)}:${pad(m)}:${pad(sec)}`;
}
