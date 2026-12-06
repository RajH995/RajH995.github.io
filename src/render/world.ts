import { TOWER } from "../flight/flightPlan";
import { smoothstep, type Vec2 } from "../flight/math";
import type { Camera } from "./camera";
import { mulberry32 } from "./sky";

/** Everything fixed to the ground: land, sea, clouds, tank farm, launch mount, tower and its catch arms. */

interface Cloud {
  x: number;
  y: number;
  w: number;
  h: number;
  puffs: { dx: number; dy: number; r: number }[];
}

export class World {
  private clouds: Cloud[] = [];
  private groundLights: { x: number; warm: boolean }[] = [];

  constructor() {
    const rand = mulberry32(42);
    for (let i = 0; i < 70; i++) {
      const w = 260 + rand() * 1100;
      const h = 50 + rand() * 120;
      const puffs = Array.from({ length: 5 + Math.floor(rand() * 5) }, () => ({
        dx: (rand() - 0.5) * w,
        dy: (rand() - 0.5) * h * 0.6,
        r: 0.25 + rand() * 0.35,
      }));
      this.clouds.push({ x: -9500 + rand() * 22000, y: 650 + rand() * 2800, w, h, puffs });
    }
    for (let i = 0; i < 90; i++) this.groundLights.push({ x: -4000 + rand() * 4600, warm: rand() > 0.3 });
  }

  drawGround(ctx: CanvasRenderingContext2D, w: number, h: number, cam: Camera): void {
    const gy = cam.toScreen({ x: 0, y: 0 }).y;
    if (gy > h + 4) return;

    // dawn haze just above the ground line
    const haze = ctx.createLinearGradient(0, gy - h * 0.18, 0, gy);
    haze.addColorStop(0, "rgba(255,150,90,0)");
    haze.addColorStop(1, "rgba(255,160,100,0.28)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, gy - h * 0.18, w, h * 0.18);

    // land
    const land = ctx.createLinearGradient(0, gy, 0, h);
    land.addColorStop(0, "#14141a");
    land.addColorStop(1, "#060609");
    ctx.fillStyle = land;
    ctx.fillRect(0, gy, w, h - gy);

    // the gulf to the east of the pad
    const shore = cam.toScreen({ x: 900, y: 0 }).x;
    if (shore < w) {
      const sea = ctx.createLinearGradient(0, gy, 0, h);
      sea.addColorStop(0, "#2a3446");
      sea.addColorStop(0.08, "#121a28");
      sea.addColorStop(1, "#05080d");
      ctx.fillStyle = sea;
      ctx.fillRect(Math.max(0, shore), gy, w - Math.max(0, shore), h - gy);
      // sun glitter
      ctx.fillStyle = "rgba(255,170,110,0.18)";
      for (let i = 0; i < 26; i++) {
        const yy = gy + 3 + i * i * 0.35;
        if (yy > h) break;
        const xx = Math.max(shore, 0) + ((i * 97) % 300) + 20;
        ctx.fillRect(xx, yy, 18 + (i % 4) * 9, 1);
      }
    }

    // ground line
    ctx.fillStyle = "rgba(255,190,140,0.35)";
    ctx.fillRect(0, gy - 1, w, 1);

    // distant lights
    for (const l of this.groundLights) {
      const p = cam.toScreen({ x: l.x, y: 0 });
      if (p.x < 0 || p.x > w) continue;
      ctx.fillStyle = l.warm ? "rgba(255,196,130,0.8)" : "rgba(200,225,255,0.7)";
      ctx.fillRect(p.x, p.y - 2, 1.5, 1.5);
    }
  }

  drawClouds(ctx: CanvasRenderingContext2D, w: number, h: number, cam: Camera, spaceness: number): void {
    const alpha = 0.22 * (1 - spaceness * 0.8);
    if (alpha < 0.01) return;
    for (const c of this.clouds) {
      const p = cam.toScreen({ x: c.x, y: c.y });
      const sw = c.w * cam.scale;
      if (p.x + sw < -50 || p.x - sw > w + 50 || p.y < -200 || p.y > h + 200) continue;
      for (const puff of c.puffs) {
        const cx = p.x + puff.dx * cam.scale;
        const cy = p.y - puff.dy * cam.scale;
        const r = puff.r * c.w * cam.scale;
        const g = ctx.createRadialGradient(cx, cy + r * 0.2, 0, cx, cy, r);
        g.addColorStop(0, `rgba(255,214,190,${alpha})`);
        g.addColorStop(0.6, `rgba(214,170,170,${alpha * 0.55})`);
        g.addColorStop(1, "rgba(160,130,150,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * (c.h / c.w) * 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** Tank farm, launch mount, tower body and the back catch arm (drawn behind the vehicle). */
  drawPadBack(ctx: CanvasRenderingContext2D, w: number, h: number, cam: Camera, armClose: number, time: number): void {
    if (!this.padVisible(cam, w, h)) return;
    const s = cam.scale;

    // tank farm
    const tanks = [
      { x: -150, w: 10, h: 30 },
      { x: -136, w: 10, h: 36 },
      { x: -122, w: 9, h: 24 },
      { x: -104, w: 12, h: 18 },
    ];
    for (const t of tanks) {
      const p = cam.toScreen({ x: t.x, y: t.h });
      ctx.fillStyle = "#1a1c23";
      roundRect(ctx, p.x, p.y, t.w * s, t.h * s, Math.min(t.w * s * 0.45, 6));
      ctx.fill();
      ctx.fillStyle = "rgba(255,170,120,0.18)";
      ctx.fillRect(p.x + t.w * s - 2, p.y + 2, 2, t.h * s - 2);
    }

    // launch mount
    const mountTop = cam.toScreen({ x: -11, y: TOWER.mountHeight });
    ctx.fillStyle = "#1d2028";
    ctx.fillRect(mountTop.x, mountTop.y, 22 * s, 2.5 * s);
    for (const lx of [-9, -3, 3, 9]) {
      const leg = cam.toScreen({ x: lx - 0.8, y: TOWER.mountHeight });
      ctx.fillRect(leg.x, leg.y, 1.6 * s, TOWER.mountHeight * s);
    }

    this.drawTower(ctx, cam, time);
    this.drawArm(ctx, cam, armClose, 2.5, "#2a2e37");
  }

  /** Front catch arm, drawn over the vehicle so the catch reads clearly. */
  drawPadFront(ctx: CanvasRenderingContext2D, w: number, h: number, cam: Camera, armClose: number): void {
    if (!this.padVisible(cam, w, h)) return;
    this.drawArm(ctx, cam, armClose, -1.5, "#3a3f4a");
  }

  private drawTower(ctx: CanvasRenderingContext2D, cam: Camera, time: number) {
    const s = cam.scale;
    const left = TOWER.x - TOWER.width / 2;
    const right = TOWER.x + TOWER.width / 2;
    const top = cam.toScreen({ x: left, y: TOWER.height });
    const base = cam.toScreen({ x: left, y: 0 });

    ctx.fillStyle = "rgba(14,16,22,0.85)";
    ctx.fillRect(top.x, top.y, TOWER.width * s, base.y - top.y);

    ctx.strokeStyle = "#323743";
    ctx.lineWidth = Math.max(1, 0.7 * s);
    ctx.beginPath();
    const bay = 9;
    for (let y = 0; y <= TOWER.height; y += bay) {
      const a = cam.toScreen({ x: left, y });
      const b = cam.toScreen({ x: right, y });
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      if (y + bay <= TOWER.height) {
        const c = cam.toScreen({ x: right, y: y + bay });
        const d = cam.toScreen({ x: left, y: y + bay });
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(c.x, c.y);
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(d.x, d.y);
      }
    }
    ctx.stroke();

    // rails, lit by the sunrise on the east side
    ctx.lineWidth = Math.max(1.5, 1.4 * s);
    ctx.strokeStyle = "#3d434f";
    line(ctx, cam.toScreen({ x: left, y: 0 }), cam.toScreen({ x: left, y: TOWER.height }));
    ctx.strokeStyle = "rgba(255,170,120,0.55)";
    line(ctx, cam.toScreen({ x: right, y: 0 }), cam.toScreen({ x: right, y: TOWER.height }));

    // crown and lightning mast
    ctx.strokeStyle = "#3d434f";
    ctx.lineWidth = Math.max(1, 0.6 * s);
    line(ctx, cam.toScreen({ x: TOWER.x, y: TOWER.height }), cam.toScreen({ x: TOWER.x, y: TOWER.height + 18 }));
    const beacon = cam.toScreen({ x: TOWER.x, y: TOWER.height + 18 });
    const on = Math.sin(time * Math.PI * 1.2) > 0.2;
    if (on) {
      const g = ctx.createRadialGradient(beacon.x, beacon.y, 0, beacon.x, beacon.y, Math.max(6, s * 4));
      g.addColorStop(0, "rgba(255,60,50,1)");
      g.addColorStop(1, "rgba(255,40,40,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(beacon.x, beacon.y, Math.max(6, s * 4), 0, Math.PI * 2);
      ctx.fill();
    }

    // arm carriage
    const car = cam.toScreen({ x: right - 2, y: TOWER.armY + 6 });
    ctx.fillStyle = "#2b2f39";
    ctx.fillRect(car.x, car.y, 5 * s, 12 * s);
  }

  private drawArm(ctx: CanvasRenderingContext2D, cam: Camera, armClose: number, yOffset: number, color: string) {
    const s = cam.scale;
    const pivot = { x: TOWER.x + TOWER.width / 2, y: TOWER.armY + yOffset };
    // Open arms swing away from the viewer, so from the side they look short.
    const length = (TOWER.armReach - pivot.x) * (0.3 + 0.7 * armClose);
    const angle = (1 - armClose) * 0.12;
    const p = cam.toScreen(pivot);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-angle);
    const L = length * s;
    const T = 3.2 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -T / 2);
    ctx.lineTo(L, -T * 0.3);
    ctx.lineTo(L, T * 0.3);
    ctx.lineTo(0, T / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,180,130,0.35)";
    ctx.fillRect(0, -T / 2, L, Math.max(1, T * 0.18));
    // truss marks
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 7; i++) {
      const x = (L / 7) * i;
      ctx.beginPath();
      ctx.moveTo(x, -T * 0.4);
      ctx.lineTo(x + L / 14, T * 0.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  private padVisible(cam: Camera, w: number, h: number): boolean {
    const base = cam.toScreen({ x: 0, y: 0 });
    const top = cam.toScreen({ x: 0, y: 200 });
    return base.y > -20 && top.y < h + 20 && base.x > -w && base.x < w * 2;
  }

  /** How close the camera is to the pad (for steam and lighting), 0..1. */
  static padProximity(altitude: number): number {
    return 1 - smoothstep(300, 1600, altitude);
  }
}

function line(ctx: CanvasRenderingContext2D, a: Vec2, b: Vec2) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}
