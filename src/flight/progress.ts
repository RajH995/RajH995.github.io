import { clamp, smootherstep01 } from "./math";

/** A scroll position that must land the vehicle exactly at progress s. */
export interface Anchor {
  scroll: number;
  s: number;
}

/**
 * Build the anchor list from each waypoint's scroll position.
 * Adds the page start (s = 0) and end (s = 1) and drops anything out of order,
 * so the mapping is always monotonic.
 */
export function buildAnchors(waypoints: Anchor[], maxScroll: number): Anchor[] {
  const sorted = [...waypoints].sort((a, b) => a.scroll - b.scroll);
  const out: Anchor[] = [{ scroll: 0, s: 0 }];
  for (const w of sorted) {
    const last = out[out.length - 1];
    const scroll = clamp(w.scroll, 0, Math.max(0, maxScroll));
    if (scroll > last.scroll && w.s >= last.s) out.push({ scroll, s: clamp(w.s) });
    else if (scroll === last.scroll && w.s >= last.s) last.s = clamp(w.s);
  }
  const last = out[out.length - 1];
  if (maxScroll > last.scroll) out.push({ scroll: maxScroll, s: 1 });
  else last.s = 1;
  return out;
}

/**
 * Map a scroll offset to flight progress.
 *
 * Between two anchors the vehicle eases in and out (smootherstep), so it
 * slows to a stop at every waypoint, giving each card a moment of stillness,
 * then accelerates toward the next one.
 */
export function scrollToProgress(scroll: number, anchors: Anchor[], ease: (t: number) => number = smootherstep01): number {
  if (anchors.length === 0) return 0;
  if (scroll <= anchors[0].scroll) return anchors[0].s;
  const last = anchors[anchors.length - 1];
  if (scroll >= last.scroll) return last.s;

  let i = 0;
  while (i < anchors.length - 2 && scroll > anchors[i + 1].scroll) i++;
  const a = anchors[i];
  const b = anchors[i + 1];
  const span = b.scroll - a.scroll;
  const t = span > 0 ? (scroll - a.scroll) / span : 1;
  return a.s + (b.s - a.s) * ease(t);
}

/** The inverse lookup used by "jump to waypoint": scroll offset for an anchor index. */
export function scrollForAnchor(anchors: Anchor[], s: number): number {
  let best = anchors[0];
  for (const a of anchors) if (Math.abs(a.s - s) < Math.abs(best.s - s)) best = a;
  return best.scroll;
}

/**
 * Map flight progress onto evenly spaced waypoints (0..1), for a timeline whose
 * ticks are spread evenly even when waypoints bunch up in s (the flip and the
 * catch happen seconds apart).
 */
export function evenSpacing(s: number, waypointS: number[]): number {
  const n = waypointS.length;
  if (n < 2) return clamp(s);
  if (s <= waypointS[0]) return 0;
  if (s >= waypointS[n - 1]) return 1;
  let i = 0;
  while (i < n - 2 && s > waypointS[i + 1]) i++;
  const a = waypointS[i];
  const b = waypointS[i + 1];
  const t = b > a ? (s - a) / (b - a) : 1;
  return (i + t) / (n - 1);
}
