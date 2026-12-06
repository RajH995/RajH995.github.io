import { smoothstep } from "../flight/math";
import type { Camera } from "./camera";
import { hex, mix, rgba } from "./color";

/** Sky, stars, and the curve of the planet when the ship is high enough to see it. */

const DAWN = { top: hex("#0b1736"), mid: hex("#3a2f63"), low: hex("#c8604a"), horizon: hex("#ffad6b") };
const SPACE = { top: hex("#010207"), mid: hex("#02030a"), low: hex("#03050d"), horizon: hex("#060914") };

interface Star {
  x: number;
  y: number;
  r: number;
  depth: number;
  phase: number;
  tint: number;
}

export class Sky {
  private stars: Star[] = [];
  private lights: { a: number; d: number; r: number }[] = [];

  constructor(seed = 7) {
    const rand = mulberry32(seed);
    for (let i = 0; i < 420; i++) {
      const depth = i < 260 ? 0.35 : i < 380 ? 0.65 : 1;
      this.stars.push({
        x: rand(),
        y: rand(),
        r: depth === 1 ? 0.9 + rand() * 1.1 : 0.4 + rand() * 0.8,
        depth,
        phase: rand() * Math.PI * 2,
        tint: rand(),
      });
    }
    for (let i = 0; i < 160; i++) this.lights.push({ a: rand(), d: rand(), r: rand() });
  }

  /** 0 on the ground at dawn, 1 in space. */
  static spaceness(altitude: number): number {
    return smoothstep(250, 7800, altitude);
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, cam: Camera, altitude: number, time: number): void {
    const t = Sky.spaceness(altitude);
    const horizonY = cam.toScreen({ x: 0, y: 0 }).y;
    const bottom = Math.max(horizonY, h);

    const g = ctx.createLinearGradient(0, 0, 0, bottom);
    g.addColorStop(0, rgba(mix(DAWN.top, SPACE.top, t)));
    g.addColorStop(0.55, rgba(mix(DAWN.mid, SPACE.mid, t)));
    g.addColorStop(0.86, rgba(mix(DAWN.low, SPACE.low, t)));
    g.addColorStop(1, rgba(mix(DAWN.horizon, SPACE.horizon, t)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    this.drawStars(ctx, w, h, cam, altitude, time);
    this.drawLimb(ctx, w, h, cam, altitude, time);
  }

  private drawStars(ctx: CanvasRenderingContext2D, w: number, h: number, cam: Camera, altitude: number, time: number) {
    const vis = 0.18 + 0.82 * smoothstep(900, 6000, altitude);
    const drift = 0.00011 * Math.max(w, h);
    for (const s of this.stars) {
      const px = mod(s.x * w - cam.focus.x * drift * s.depth, w);
      const py = mod(s.y * h + cam.focus.y * drift * s.depth * 0.6, h);
      // fade stars near a bright low horizon
      const horizonFade = 1 - smoothstep(0.55, 1, py / h) * (1 - vis);
      const twinkle = 0.75 + 0.25 * Math.sin(time * (1.3 + s.depth) + s.phase);
      const a = vis * twinkle * horizonFade * (0.45 + 0.55 * s.depth);
      if (a <= 0.02) continue;
      ctx.fillStyle = s.tint > 0.85 ? `rgba(255,214,170,${a})` : s.tint < 0.15 ? `rgba(170,210,255,${a})` : `rgba(235,240,255,${a})`;
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawLimb(ctx: CanvasRenderingContext2D, w: number, h: number, cam: Camera, altitude: number, time: number) {
    const v = smoothstep(6800, 10200, altitude);
    if (v <= 0.001) return;
    const R = Math.max(w, h) * 1.6;
    const rise = h * (0.05 + 0.2 * v);
    const cx = w * 0.5 - cam.focus.x * 0.00002 * w;
    const cy = h + R - rise;

    ctx.save();
    ctx.globalAlpha = v;

    // atmosphere glow
    const glow = ctx.createRadialGradient(cx, cy, R * 0.985, cx, cy, R * 1.06);
    glow.addColorStop(0, "rgba(90,170,255,0.55)");
    glow.addColorStop(0.25, "rgba(70,140,255,0.22)");
    glow.addColorStop(1, "rgba(40,80,200,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.06, 0, Math.PI * 2);
    ctx.fill();

    // night side of the planet
    const body = ctx.createRadialGradient(cx, cy - R * 0.9, R * 0.1, cx, cy, R);
    body.addColorStop(0, "#0d2c5c");
    body.addColorStop(0.75, "#071833");
    body.addColorStop(1, "#0a2347");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // city lights scattered near the visible edge
    for (const l of this.lights) {
      const ang = -Math.PI / 2 + (l.a - 0.5) * 0.9;
      const dist = R * (0.995 - l.d * 0.05);
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      if (y > h || x < 0 || x > w) continue;
      const flicker = 0.6 + 0.4 * Math.sin(time * 2 + l.r * 20);
      ctx.fillStyle = `rgba(255,190,120,${0.55 * flicker})`;
      ctx.fillRect(x, y, l.r > 0.7 ? 2 : 1, 1);
    }

    // thin bright rim
    ctx.strokeStyle = "rgba(160,215,255,0.85)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    // sunrise glint on the left edge
    const sx = cx - Math.cos(0.42) * R;
    const sy = cy - Math.sin(0.42) * R;
    const sun = ctx.createRadialGradient(sx, sy, 0, sx, sy, w * 0.35);
    sun.addColorStop(0, "rgba(255,230,190,0.75)");
    sun.addColorStop(0.08, "rgba(255,170,90,0.35)");
    sun.addColorStop(1, "rgba(255,120,60,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

/** Tiny deterministic PRNG so the sky looks the same on every visit. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
