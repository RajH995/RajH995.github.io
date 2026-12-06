import {
  EVENTS,
  VEHICLE,
  armsClosed,
  attitude,
  engines,
  plasma,
  separation,
  stagingFlash,
  trajectory,
} from "../flight/flightPlan";
import { clamp, smoothstep, type Vec2 } from "../flight/math";
import { Camera } from "./camera";
import { Particles } from "./particles";
import { Sky } from "./sky";
import { drawBooster, drawPlasma, drawPlume, drawRcs, drawShip } from "./vehicle";
import { World } from "./world";

/** Where the ship should sit on screen, as fractions of the viewport. */
export interface Framing {
  x: number;
  y: number;
}

export interface Waypoint {
  s: number;
  label: string;
}

const STACK_OFFSET = VEHICLE.shipLength / 2 + VEHICLE.boosterLength / 2;

/**
 * Draws one frame of the flight for a given progress s. Everything except
 * smoke and camera shake is a pure function of s, so scrubbing backwards and
 * forwards always looks right.
 */
export class Scene {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly cam = new Camera();
  private readonly sky = new Sky();
  private readonly world = new World();
  private readonly steam = new Particles();
  private w = 0;
  private h = 0;
  private dpr = 1;
  private frame: Framing = { x: 0.68, y: 0.52 };
  private target: Framing = { x: 0.68, y: 0.52 };
  private lastS = 0;
  private shake = 0;
  private catchFlash = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly waypoints: Waypoint[],
    private readonly reducedMotion: boolean,
  ) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
  }

  setFraming(f: Framing, immediate = false): void {
    this.target = f;
    if (immediate) this.frame = { ...f };
  }

  render(s: number, dt: number, time: number): void {
    const { ctx, cam, w, h } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const pos = trajectory.pointAt(s);
    const heading = trajectory.headingAt(s);
    const nose = attitude(s, heading);
    const eng = engines(s);
    const sep = separation(s);
    const heat = plasma(s);
    const arms = armsClosed(s);
    const spaceness = Sky.spaceness(pos.y);
    const vacuum = smoothstep(3500, 8000, pos.y);

    this.updateCamera(pos, dt, s, eng.booster);

    this.sky.draw(ctx, w, h, cam, pos.y, time);
    this.world.drawClouds(ctx, w, h, cam, spaceness);
    this.world.drawGround(ctx, w, h, cam);
    this.drawPath(s, spaceness);
    this.world.drawPadBack(ctx, w, h, cam, arms, time);

    const vis = this.vehicleScale();
    const shipScreen = cam.toScreen(pos);
    const noseDir: Vec2 = { x: Math.cos(nose), y: -Math.sin(nose) }; // screen space

    // booster: attached until hot staging, then tumbles away for its boostback
    if (sep < 1) {
      let bx: number;
      let by: number;
      let bAngle = nose;
      if (sep === 0) {
        bx = shipScreen.x - noseDir.x * STACK_OFFSET * vis;
        by = shipScreen.y - noseDir.y * STACK_OFFSET * vis;
      } else {
        const stagePos = cam.toScreen(trajectory.pointAt(EVENTS.staging));
        const stageHeading = trajectory.headingAt(EVENTS.staging);
        const d: Vec2 = { x: Math.cos(stageHeading), y: -Math.sin(stageHeading) };
        const fall = Math.pow(sep, 1.4) * 150;
        const drop = sep * sep * 90;
        bx = stagePos.x - d.x * (STACK_OFFSET + fall) * vis;
        by = stagePos.y - d.y * (STACK_OFFSET + fall) * vis + drop * vis;
        bAngle = stageHeading + sep * 2.7;
      }
      const alpha = 1 - smoothstep(0.65, 1, sep);
      const boostback = sep > 0 ? Math.sin(clamp((sep - 0.3) / 0.4) * Math.PI) : 0;
      this.withLocal(bx, by, bAngle, vis, alpha, () => {
        drawPlume(ctx, VEHICLE.boosterLength / 2 + 1.8, VEHICLE.width * 1.05, Math.max(eng.booster, boostback * 0.6), vacuum, time, 1.6);
        drawBooster(ctx, 1 / vis);
      });
    }

    // ship
    const flowWorld = trajectory.tangentAt(s);
    const flowLocal = toLocal({ x: flowWorld.x, y: -flowWorld.y }, nose);
    const coasting = s > EVENTS.seco + 0.01 && s < EVENTS.deorbit - 0.04 ? 1 : 0;
    this.withLocal(shipScreen.x, shipScreen.y, nose, vis, 1, () => {
      drawPlume(ctx, VEHICLE.shipLength / 2 + 2.4, VEHICLE.width * 0.75, eng.ship, vacuum, time, 0.9);
      drawPlasma(ctx, heat, flowLocal, time, "wake"); // behind the hull, so the body stays readable
      drawShip(ctx, 1 / vis);
      drawPlasma(ctx, heat, flowLocal, time, "shock");
      drawRcs(ctx, coasting, time);
    });

    this.drawStagingFlash(s, shipScreen, noseDir, vis);
    this.world.drawPadFront(ctx, w, h, cam, arms);
    this.steam.draw(ctx, cam);
    this.drawCatchFlash(shipScreen, vis);
    this.drawGrade(heat);

    // steam keeps rolling while the booster is lit close to the ground
    const boosterBase = pos.y - STACK_OFFSET - VEHICLE.boosterLength / 2;
    const steamRate = eng.booster * (1 - smoothstep(120, 650, boosterBase)) * (this.reducedMotion ? 0.35 : 1);
    if (steamRate > 0.01) this.steam.emitSteam({ x: 0, y: 2 }, steamRate * 1.6, dt);
    this.steam.update(dt);
    this.lastS = s;
  }

  /** Lock the camera to the ship, zoom with altitude, and add shake at big moments. */
  private updateCamera(pos: Vec2, dt: number, s: number, boosterThrottle: number) {
    const { cam, w, h } = this;
    const span = Camera.viewSpan(pos.y);
    cam.scale = Math.min(h / span, w / (span * 0.62));
    const k = 1 - Math.exp(-dt * 3.2);
    this.frame.x += (this.target.x - this.frame.x) * k;
    this.frame.y += (this.target.y - this.frame.y) * k;
    cam.anchor = { x: this.frame.x * w, y: this.frame.y * h };
    cam.focus = pos;

    if (this.lastS < EVENTS.staging && s >= EVENTS.staging) this.shake = 0.7;
    if (this.lastS < 0.999 && s >= 0.999) {
      this.shake = 0.6;
      this.catchFlash = 1;
    }
    this.shake = Math.max(0, this.shake - dt);
    this.catchFlash = Math.max(0, this.catchFlash - dt * 0.8);

    const rumble = boosterThrottle * World.padProximity(pos.y) * 2.2;
    const amp = this.reducedMotion ? 0 : this.shake * 7 + rumble;
    cam.shake = { x: (Math.random() - 0.5) * amp, y: (Math.random() - 0.5) * amp };
  }

  /** The vehicle never shrinks below an icon size, so it stays readable when the camera zooms out. */
  private vehicleScale(): number {
    const minPx = clamp(Math.min(this.w, this.h) * 0.1, 52, 96);
    return Math.max(this.cam.scale, minPx / VEHICLE.shipLength);
  }

  private withLocal(x: number, y: number, nose: number, scale: number, alpha: number, draw: () => void) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 2 - nose);
    ctx.scale(scale, scale);
    draw();
    ctx.restore();
  }

  private drawPath(s: number, spaceness: number) {
    const { ctx, cam, w, h } = this;
    const toScreen = (pts: Vec2[]) => pts.map((p) => cam.toScreen(p));

    // remaining route
    const ahead = toScreen(trajectory.slice(s, 1, 0.0015));
    ctx.save();
    ctx.setLineDash([5, 9]);
    ctx.strokeStyle = "rgba(220,232,255,0.28)";
    ctx.lineWidth = 1.25;
    strokePolyline(ctx, ahead);
    ctx.restore();

    // exhaust trail, only while climbing through the lower atmosphere
    if (spaceness < 0.95 && s < EVENTS.seco) {
      const trail = toScreen(trajectory.slice(Math.max(0, s - 0.09), s, 0.001));
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(255,226,205,${0.16 * (1 - spaceness)})`;
      ctx.lineWidth = 14;
      strokePolyline(ctx, trail);
      ctx.restore();
    }

    // flown route
    const flown = toScreen(trajectory.slice(0, s, 0.0015));
    ctx.save();
    ctx.strokeStyle = "rgba(255,120,50,0.9)";
    ctx.shadowColor = "rgba(255,110,40,0.8)";
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2;
    strokePolyline(ctx, flown);
    ctx.restore();

    // waypoint markers
    const ship = cam.toScreen(trajectory.pointAt(s));
    ctx.save();
    ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textBaseline = "middle";
    this.waypoints.forEach((wp, i) => {
      if (wp.s <= 0) return;
      const p = cam.toScreen(trajectory.pointAt(wp.s));
      if (p.x < -40 || p.x > w + 40 || p.y < -40 || p.y > h + 40) return;
      const passed = wp.s <= s + 1e-4;
      const size = passed ? 5 : 4;
      ctx.fillStyle = passed ? "#ff7a32" : "rgba(230,238,255,0.75)";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - size);
      ctx.lineTo(p.x + size, p.y);
      ctx.lineTo(p.x, p.y + size);
      ctx.lineTo(p.x - size, p.y);
      ctx.closePath();
      ctx.fill();
      if (Math.hypot(p.x - ship.x, p.y - ship.y) < 90) return;
      ctx.fillStyle = passed ? "rgba(255,170,120,0.95)" : "rgba(220,230,250,0.7)";
      ctx.fillText(`${String(i + 1).padStart(2, "0")} ${wp.label.toUpperCase()}`, p.x + 10, p.y);
    });
    ctx.restore();
  }

  private drawStagingFlash(s: number, ship: Vec2, noseDir: Vec2, vis: number) {
    const f = stagingFlash(s);
    if (f <= 0.01) return;
    const { ctx } = this;
    const x = ship.x - noseDir.x * (VEHICLE.shipLength / 2) * vis;
    const y = ship.y - noseDir.y * (VEHICLE.shipLength / 2) * vis;
    const r = (14 + 30 * f) * vis;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,250,235,${0.95 * f})`);
    g.addColorStop(0.3, `rgba(255,170,80,${0.6 * f})`);
    g.addColorStop(1, "rgba(255,90,40,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawCatchFlash(ship: Vec2, vis: number) {
    if (this.catchFlash <= 0.01) return;
    const { ctx } = this;
    const a = this.catchFlash;
    const p = { x: ship.x, y: ship.y - 14 * vis };
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 120 * a + 20);
    g.addColorStop(0, `rgba(255,240,220,${0.7 * a})`);
    g.addColorStop(1, "rgba(255,160,90,0)");
    ctx.fillStyle = g;
    ctx.fillRect(p.x - 160, p.y - 160, 320, 320);
    ctx.restore();
  }

  /** Vignette, plus a hot tint across the frame during peak heating. */
  private drawGrade(heat: number) {
    const { ctx, w, h } = this;
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    if (heat > 0.01) {
      ctx.fillStyle = `rgba(255,70,40,${0.07 * heat})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
}

function strokePolyline(ctx: CanvasRenderingContext2D, pts: Vec2[]) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

/** Rotate a screen-space direction into the vehicle's local frame (nose toward -y). */
function toLocal(v: Vec2, nose: number): Vec2 {
  const a = -(Math.PI / 2 - nose);
  return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) };
}
