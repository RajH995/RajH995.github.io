import type { Vec2 } from "../flight/math";
import type { Camera } from "./camera";

/** World-space billows: launch-pad steam and the dust kicked up at the catch. */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  grow: number;
  life: number;
  age: number;
  shade: number;
}

export class Particles {
  private list: Particle[] = [];
  private readonly max: number;

  constructor(max = 260) {
    this.max = max;
  }

  /** Steam rolling out from the base of the mount while the booster is lit near the ground. */
  emitSteam(origin: Vec2, rate: number, dt: number): void {
    const count = Math.min(12, Math.floor(rate * dt * 60 + Math.random()));
    for (let i = 0; i < count; i++) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.push({
        x: origin.x + (Math.random() - 0.5) * 16,
        y: origin.y + Math.random() * 6,
        vx: dir * (18 + Math.random() * 45),
        vy: 2 + Math.random() * 10,
        r: 8 + Math.random() * 10,
        grow: 7 + Math.random() * 9,
        life: 3.5 + Math.random() * 3.5,
        age: 0,
        shade: Math.random(),
      });
    }
  }

  update(dt: number): void {
    for (const p of this.list) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 0.55 * dt;
      p.vy *= 1 - 0.2 * dt;
      p.r += p.grow * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx: CanvasRenderingContext2D, cam: Camera): void {
    for (const p of this.list) {
      const s = cam.toScreen(p);
      const r = p.r * cam.scale;
      if (r < 0.5) continue;
      const fade = Math.min(1, p.age * 3) * (1 - p.age / p.life);
      const warm = 200 + p.shade * 40;
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
      g.addColorStop(0, `rgba(${warm + 15},${warm},${warm - 10},${0.5 * fade})`);
      g.addColorStop(1, `rgba(${warm},${warm - 20},${warm - 30},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  clear(): void {
    this.list = [];
  }

  private push(p: Particle) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push(p);
  }
}
