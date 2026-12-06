import { PATH, formatClock, telemetry, trajectory } from "../flight/flightPlan";
import { evenSpacing } from "../flight/progress";
import type { Mission } from "../data/missions";
import { PROFILE } from "../data/profile";
import { externalLink, h } from "./dom";

/** Heads-up display: mission clock, phase, altitude/speed, a waypoint timeline, and a trajectory minimap. */

export interface HudWaypoint {
  id: string;
  s: number;
  short: string;
}

export class Hud {
  readonly root: HTMLElement;
  private clock!: HTMLElement;
  private phase!: HTMLElement;
  private alt!: HTMLElement;
  private vel!: HTMLElement;
  private signal!: HTMLElement;
  private fill!: HTMLElement;
  private ticks: HTMLElement[] = [];
  private dot!: SVGCircleElement;
  private trail!: SVGPolylineElement;
  private readonly mapPts: { x: number; y: number }[];

  constructor(
    private readonly waypoints: HudWaypoint[],
    onJump: (id: string) => void,
  ) {
    this.mapPts = Array.from({ length: 241 }, (_, i) => this.mapPoint(i / 240));
    this.root = h("div", { class: "hud" });
    this.root.append(this.buildTop(), this.buildTimeline(onJump), this.buildMinimap(onJump));
  }

  update(s: number, time: number, blackout: number): void {
    const t = telemetry(s);
    this.clock.textContent = formatClock(t.clock);
    this.phase.textContent = t.phase;
    const garble = blackout > 0.55 && Math.sin(time * 37) > -0.2;
    this.alt.textContent = garble ? scramble(t.altitudeKm.toFixed(1)) : t.altitudeKm.toFixed(1);
    this.vel.textContent = garble ? scramble(Math.round(t.speedKmh).toLocaleString("en-US")) : Math.round(t.speedKmh).toLocaleString("en-US");
    this.root.classList.toggle("is-blackout", blackout > 0.55);
    this.signal.textContent = blackout > 0.55 ? "Plasma blackout · telemetry unverified" : "Telemetry nominal";

    this.fill.style.transform = `scaleX(${evenSpacing(s, this.waypoints.map((w) => w.s))})`;
    this.ticks.forEach((tick, i) => tick.classList.toggle("is-passed", this.waypoints[i].s <= s + 1e-4));

    const p = this.mapPoint(s);
    this.dot.setAttribute("cx", p.x.toFixed(1));
    this.dot.setAttribute("cy", p.y.toFixed(1));
    const n = Math.max(2, Math.round(s * 160));
    const pts = Array.from({ length: n + 1 }, (_, i) => this.mapPoint((s * i) / n));
    this.trail.setAttribute("points", pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" "));
  }

  setActive(id: string | null): void {
    this.ticks.forEach((tick, i) => tick.classList.toggle("is-active", this.waypoints[i].id === id));
  }

  private buildTop(): HTMLElement {
    this.clock = h("span", { class: "hud__clock" }, "T+00:00:00");
    this.phase = h("span", { class: "hud__phase" }, "Pre-launch");
    this.alt = h("b", {}, "0.0");
    this.vel = h("b", {}, "0");
    this.signal = h("span", { class: "hud__signal" }, "Telemetry nominal");
    return h(
      "header",
      { class: "hud__top" },
      h("a", { class: "hud__brand", href: "#pad", "aria-label": `${PROFILE.name}, back to the launch pad` }, h("span", { class: "hud__mark" }, "RH"), h("span", { class: "hud__flight" }, `Flight ${PROFILE.callsign}`)),
      h("div", { class: "hud__mission", "aria-live": "off" }, this.clock, this.phase, this.signal),
      h(
        "div",
        { class: "hud__readouts", "aria-hidden": "true" },
        h("span", { class: "hud__readout" }, h("i", {}, "Alt"), this.alt, h("em", {}, "km")),
        h("span", { class: "hud__readout" }, h("i", {}, "Vel"), this.vel, h("em", {}, "km/h")),
      ),
      h("nav", { class: "hud__links", "aria-label": "Links" }, externalLink(PROFILE.resume, "Resume", "hud__link hud__link--primary"), externalLink(PROFILE.github, "GitHub", "hud__link")),
    );
  }

  private buildTimeline(onJump: (id: string) => void): HTMLElement {
    this.fill = h("span", { class: "timeline__fill" });
    const list = h("ol", { class: "timeline__list" });
    this.waypoints.forEach((wp, i) => {
      const btn = h("button", { type: "button", class: "timeline__tick", style: `left:${((i / (this.waypoints.length - 1)) * 100).toFixed(2)}%`, "aria-label": `Jump to ${wp.short}` }, h("span", { class: "timeline__label" }, `${String(i + 1).padStart(2, "0")} ${wp.short}`));
      btn.addEventListener("click", () => onJump(wp.id));
      this.ticks.push(btn);
      list.append(h("li", {}, btn));
    });
    return h("nav", { class: "timeline", "aria-label": "Flight waypoints" }, h("div", { class: "timeline__track" }, this.fill), list);
  }

  private buildMinimap(onJump: (id: string) => void): HTMLElement {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 160 120");
    svg.setAttribute("class", "minimap__svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Trajectory overview");

    const route = document.createElementNS(NS, "polyline");
    route.setAttribute("points", this.mapPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    route.setAttribute("class", "minimap__route");
    this.trail = document.createElementNS(NS, "polyline");
    this.trail.setAttribute("class", "minimap__trail");
    svg.append(route, this.trail);

    const ground = document.createElementNS(NS, "line");
    const g = this.mapWorld({ x: 0, y: 0 });
    ground.setAttribute("x1", "6");
    ground.setAttribute("x2", "154");
    ground.setAttribute("y1", g.y.toFixed(1));
    ground.setAttribute("y2", g.y.toFixed(1));
    ground.setAttribute("class", "minimap__ground");
    svg.append(ground);

    for (const wp of this.waypoints) {
      const p = this.mapPoint(wp.s);
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", p.x.toFixed(1));
      c.setAttribute("cy", p.y.toFixed(1));
      c.setAttribute("r", "2.2");
      c.setAttribute("class", "minimap__wp");
      c.addEventListener("click", () => onJump(wp.id));
      const title = document.createElementNS(NS, "title");
      title.textContent = wp.short;
      c.append(title);
      svg.append(c);
    }
    this.dot = document.createElementNS(NS, "circle");
    this.dot.setAttribute("r", "3.4");
    this.dot.setAttribute("class", "minimap__ship");
    svg.append(this.dot);

    return h("aside", { class: "minimap", "aria-label": "Trajectory minimap" }, h("span", { class: "minimap__title" }, "Trajectory"), svg as unknown as HTMLElement);
  }

  private mapPoint(s: number) {
    return this.mapWorld(trajectory.pointAt(s));
  }

  private mapWorld(p: { x: number; y: number }) {
    const xs = PATH.map((q) => q.x);
    const ys = PATH.map((q) => q.y);
    const minX = Math.min(...xs) - 400;
    const maxX = Math.max(...xs) + 400;
    const maxY = Math.max(...ys) + 600;
    const sx = 148 / (maxX - minX);
    const sy = 100 / maxY;
    return { x: 6 + (p.x - minX) * sx, y: 110 - p.y * sy };
  }
}

function scramble(text: string): string {
  const glyphs = "0123456789#%/";
  return text.replace(/[0-9]/g, () => glyphs[Math.floor(Math.random() * glyphs.length)]);
}

export function hudWaypoints(missions: Mission[], sOf: (m: Mission) => number): HudWaypoint[] {
  return missions.map((m) => ({ id: m.id, s: sOf(m), short: m.short }));
}
