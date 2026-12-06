import "./styles/main.css";
import { MISSIONS, type Mission } from "./data/missions";
import { EVENTS, plasma } from "./flight/flightPlan";
import { clamp } from "./flight/math";
import { buildAnchors, scrollToProgress, type Anchor } from "./flight/progress";
import { Scene, type Framing } from "./render/scene";
import { Hud, hudWaypoints } from "./ui/hud";
import { initLightbox } from "./ui/lightbox";
import { buildDebrief, buildHero, buildMission } from "./ui/sections";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.getElementById("scene") as HTMLCanvasElement;
const flight = document.getElementById("flight") as HTMLElement;

const sOf = (m: Mission) => EVENTS[m.event];
flight.append(buildHero(), ...MISSIONS.map((m, i) => buildMission(m, i, MISSIONS.length)), buildDebrief());
initLightbox(flight);

const waypoints = hudWaypoints(MISSIONS, sOf);
const hud = new Hud(waypoints, jumpTo);
document.body.append(hud.root);

let scene: Scene | null = null;
try {
  scene = new Scene(canvas, waypoints.map((w) => ({ s: w.s, label: w.short })), reducedMotion);
} catch {
  document.body.classList.add("no-canvas");
}

const sections = Array.from(flight.querySelectorAll<HTMLElement>(".stop"));
const debrief = document.getElementById("debrief") as HTMLElement;
let anchors: Anchor[] = [];
let centers: number[] = [];
let halves: number[] = [];
let arrivals: number[] = [];

/**
 * Scroll offset at which the ship reaches each waypoint. On wide screens the
 * card is centred beside the ship; on phones the ship arrives while the card
 * is still entering from below, so the rocket stays in view above it.
 */
function measure(): void {
  const vh = window.innerHeight;
  const narrow = window.innerWidth < 900;
  const maxScroll = document.documentElement.scrollHeight - vh;
  const top = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
  centers = sections.map((sec) => top(sec) + sec.offsetHeight / 2);
  halves = sections.map((sec) => sec.offsetHeight / 2);
  arrivals = sections.map((sec, i) => {
    if (i === 0) return 0;
    const card = sec.querySelector(".card");
    return narrow && card ? top(card) - vh * 0.6 : centers[i] - vh / 2;
  });
  anchors = buildAnchors(
    sections.map((sec, i) => ({ scroll: arrivals[i], s: Number(sec.dataset.s) })),
    maxScroll,
  );
}

let active: HTMLElement = sections[0];
const focusCache = new Map<HTMLElement, number>();

function updateFocus(): void {
  const mid = window.scrollY + window.innerHeight / 2;
  let best = 0;
  let bestDist = Infinity;
  sections.forEach((sec, i) => {
    const dist = Math.abs(mid - centers[i]);
    const focus = clamp(1 - dist / (halves[i] * 0.92));
    if (Math.abs((focusCache.get(sec) ?? -1) - focus) > 0.004) {
      sec.style.setProperty("--focus", focus.toFixed(3));
      focusCache.set(sec, focus);
    }
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  });
  if (sections[best] !== active) {
    active = sections[best];
    hud.setActive(active.id === "pad" ? null : active.id);
  }
  scene?.setFraming(framingFor(active));
  document.body.classList.toggle("is-debrief", debrief.getBoundingClientRect().top < window.innerHeight * 0.55);
}

function framingFor(sec: HTMLElement): Framing {
  const narrow = window.innerWidth < 900;
  const isHero = sec.id === "pad";
  if (narrow) return { x: 0.5, y: isHero ? 0.7 : 0.3 };
  if (isHero) return { x: 0.72, y: 0.55 };
  return sec.dataset.side === "right" ? { x: 0.3, y: 0.5 } : { x: 0.7, y: 0.5 };
}

function jumpTo(id: string): void {
  const i = sections.findIndex((sec) => sec.id === id);
  if (i < 0) return;
  window.scrollTo({ top: arrivals[i], behavior: reducedMotion ? "auto" : "smooth" });
}

window.addEventListener("keydown", (e) => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.target as HTMLElement).closest("input, textarea, dialog")) return;
  const i = sections.indexOf(active);
  if (e.key === "ArrowRight" || e.key === "j") {
    e.preventDefault();
    jumpTo(sections[Math.min(sections.length - 1, i + 1)].id);
  } else if (e.key === "ArrowLeft" || e.key === "k") {
    e.preventDefault();
    jumpTo(sections[Math.max(0, i - 1)].id);
  }
});

// countdown on the pad, purely for atmosphere
const countdown = document.getElementById("countdown");
let remaining = 10;
const timer = window.setInterval(() => {
  remaining -= 1;
  if (!countdown) return;
  if (remaining <= 0) {
    countdown.textContent = "Go for launch";
    countdown.classList.add("is-go");
    window.clearInterval(timer);
  } else countdown.textContent = `T-00:00:${String(remaining).padStart(2, "0")}`;
}, 1000);

const stamp = document.getElementById("catch-stamp");
let s = 0;
let pinned: number | null = null; // dev only: hold the flight at a fixed progress

/** Advance the flight by `elapsed` seconds of wall-clock time and draw. */
function step(elapsed: number, nowSec: number): void {
  const dt = Math.min(0.05, elapsed); // for animation steps
  const target = pinned ?? scrollToProgress(window.scrollY, anchors);
  // ease by wall-clock time, so a throttled tab still catches up promptly
  const k = reducedMotion ? 1 : 1 - Math.exp(-Math.min(elapsed, 0.5) * 5);
  s += (target - s) * k;
  if (Math.abs(target - s) < 1e-6) s = target;

  updateFocus();
  scene?.render(s, dt, nowSec);
  hud.update(s, nowSec, plasma(s));
  stamp?.classList.toggle("is-on", s >= 0.999);
  document.body.classList.toggle("is-launched", s > 0.0005);
}

let last = performance.now();
function frame(now: number): void {
  step((now - last) / 1000, now / 1000);
  last = now;
  requestAnimationFrame(frame);
}

measure();
scene?.setFraming(framingFor(sections[0]), true);
window.addEventListener("resize", () => {
  scene?.resize();
  measure();
});
window.addEventListener("load", measure);
new ResizeObserver(measure).observe(flight);
document.fonts?.ready.then(measure);
requestAnimationFrame(frame);

// dev console helpers: __flight.s, __flight.pin(0.78), __flight.pin(null)
if (import.meta.env.DEV) {
  Object.defineProperty(window, "__flight", {
    value: {
      get s() {
        return s;
      },
      get anchors() {
        return anchors;
      },
      get scene() {
        return scene;
      },
      pin(v: number | null) {
        pinned = v;
        if (v !== null) s = v;
      },
      /** run the loop for `seconds` of simulated time at 60 fps (the hidden preview pane throttles rAF) */
      advance(seconds: number) {
        const start = performance.now() / 1000;
        for (let i = 0; i < seconds * 60; i++) step(1 / 60, start + i / 60);
      },
    },
  });
}
