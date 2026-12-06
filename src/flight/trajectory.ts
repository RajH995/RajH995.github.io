import { clamp, type Vec2 } from "./math";

/**
 * A smooth flight path through control points.
 *
 * The path is a centripetal Catmull-Rom spline (no cusps or self-loops between
 * points), resampled by arc length so that the progress value s in [0, 1]
 * moves along the path at constant speed. Everything that depends on "where is
 * the vehicle" reads from here.
 */
export class Trajectory {
  readonly length: number;
  private readonly pts: Vec2[];
  private readonly cum: number[];
  private readonly controlS: number[];

  constructor(controlPoints: Vec2[], samplesPerSegment = 64) {
    if (controlPoints.length < 2) throw new Error("A trajectory needs at least two control points");
    const cps = controlPoints;
    const pts: Vec2[] = [{ ...cps[0] }];
    const controlIndex: number[] = [0];

    // Phantom points mirrored past each end, so the path leaves the first point
    // and arrives at the last one heading straight along the end segments.
    const last = cps.length - 1;
    const before = reflect(cps[0], cps[1]);
    const after = reflect(cps[last], cps[last - 1]);
    const at = (j: number) => (j < 0 ? before : j > last ? after : cps[j]);

    for (let i = 0; i < cps.length - 1; i++) {
      const p0 = at(i - 1);
      const p1 = cps[i];
      const p2 = cps[i + 1];
      const p3 = at(i + 2);
      for (let k = 1; k <= samplesPerSegment; k++) {
        pts.push(catmullRom(p0, p1, p2, p3, k / samplesPerSegment));
      }
      controlIndex.push(pts.length - 1);
    }

    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    }

    this.pts = pts;
    this.cum = cum;
    this.length = cum[cum.length - 1];
    this.controlS = controlIndex.map((idx) => cum[idx] / this.length);
  }

  /** Progress s at which the path passes control point i. */
  sAtControl(i: number): number {
    const s = this.controlS[i];
    if (s === undefined) throw new RangeError(`No control point ${i}`);
    return s;
  }

  get controlCount(): number {
    return this.controlS.length;
  }

  pointAt(s: number): Vec2 {
    const target = clamp(s) * this.length;
    const i = this.segmentIndex(target);
    const segLen = this.cum[i + 1] - this.cum[i];
    const t = segLen > 0 ? (target - this.cum[i]) / segLen : 0;
    const a = this.pts[i];
    const b = this.pts[i + 1];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  /** Unit direction of travel at s. */
  tangentAt(s: number): Vec2 {
    const e = 10 / this.length; // look 10 m either side
    const a = this.pointAt(Math.max(0, s - e));
    const b = this.pointAt(Math.min(1, s + e));
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  }

  /** Direction of travel as a world angle (0 = +x, PI/2 = straight up). */
  headingAt(s: number): number {
    const t = this.tangentAt(s);
    return Math.atan2(t.y, t.x);
  }

  /** Points along the path between s0 and s1, for drawing. */
  slice(s0: number, s1: number, step = 0.002): Vec2[] {
    const a = clamp(Math.min(s0, s1));
    const b = clamp(Math.max(s0, s1));
    const out: Vec2[] = [];
    for (let s = a; s < b; s += step) out.push(this.pointAt(s));
    out.push(this.pointAt(b));
    return out;
  }

  private segmentIndex(target: number): number {
    let lo = 0;
    let hi = this.cum.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.cum[mid] <= target) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }
}

/** The point mirrored from `other` through `end`. */
function reflect(end: Vec2, other: Vec2): Vec2 {
  return { x: 2 * end.x - other.x, y: 2 * end.y - other.y };
}

/** Centripetal (alpha = 0.5) Catmull-Rom between p1 and p2. */
function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const knot = (a: Vec2, b: Vec2) => Math.max(Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)), 1e-4);
  const t0 = 0;
  const t1 = t0 + knot(p0, p1);
  const t2 = t1 + knot(p1, p2);
  const t3 = t2 + knot(p2, p3);
  const u = t1 + (t2 - t1) * t;

  const mix = (a: Vec2, b: Vec2, ta: number, tb: number): Vec2 => {
    const w = tb - ta === 0 ? 0 : (u - ta) / (tb - ta);
    return { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w };
  };
  const a1 = mix(p0, p1, t0, t1);
  const a2 = mix(p1, p2, t1, t2);
  const a3 = mix(p2, p3, t2, t3);
  const b1 = mix(a1, a2, t0, t2);
  const b2 = mix(a2, a3, t1, t3);
  return mix(b1, b2, t1, t2);
}
