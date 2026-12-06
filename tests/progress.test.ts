import { describe, expect, it } from "vitest";
import { buildAnchors, evenSpacing, scrollForAnchor, scrollToProgress } from "../src/flight/progress";

describe("buildAnchors", () => {
  it("adds the page start and end", () => {
    const anchors = buildAnchors([{ scroll: 500, s: 0.3 }], 1000);
    expect(anchors[0]).toEqual({ scroll: 0, s: 0 });
    expect(anchors[anchors.length - 1]).toEqual({ scroll: 1000, s: 1 });
  });

  it("sorts waypoints and drops ones that would run the flight backwards", () => {
    const anchors = buildAnchors(
      [
        { scroll: 600, s: 0.6 },
        { scroll: 200, s: 0.2 },
        { scroll: 400, s: 0.1 }, // s goes backwards: dropped
      ],
      1000,
    );
    expect(anchors.map((a) => a.s)).toEqual([0, 0.2, 0.6, 1]);
  });

  it("pins s = 1 to the last waypoint when it sits at the bottom of the page", () => {
    const anchors = buildAnchors([{ scroll: 1000, s: 1 }], 1000);
    expect(anchors[anchors.length - 1]).toEqual({ scroll: 1000, s: 1 });
  });

  it("clamps waypoints that fall past the scrollable range", () => {
    const anchors = buildAnchors([{ scroll: 5000, s: 0.9 }], 1000);
    expect(anchors.every((a) => a.scroll <= 1000)).toBe(true);
  });
});

describe("scrollToProgress", () => {
  const anchors = buildAnchors(
    [
      { scroll: 1000, s: 0.25 },
      { scroll: 2000, s: 0.5 },
    ],
    4000,
  );

  it("lands exactly on each waypoint", () => {
    for (const a of anchors) expect(scrollToProgress(a.scroll, anchors)).toBeCloseTo(a.s, 9);
  });

  it("is monotonic in scroll", () => {
    let prev = -1;
    for (let y = 0; y <= 4000; y += 25) {
      const s = scrollToProgress(y, anchors);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });

  it("eases: the vehicle is nearly still just after a waypoint", () => {
    const justAfter = scrollToProgress(1010, anchors) - 0.25;
    const midway = scrollToProgress(1510, anchors) - scrollToProgress(1500, anchors);
    expect(justAfter).toBeLessThan(midway / 10);
  });

  it("clamps above and below the page", () => {
    expect(scrollToProgress(-50, anchors)).toBe(0);
    expect(scrollToProgress(99999, anchors)).toBe(1);
  });

  it("finds the scroll offset for a waypoint", () => {
    expect(scrollForAnchor(anchors, 0.5)).toBe(2000);
  });
});

describe("evenSpacing", () => {
  const wps = [0.1, 0.2, 0.9, 1];

  it("puts each waypoint on an even tick", () => {
    wps.forEach((s, i) => expect(evenSpacing(s, wps)).toBeCloseTo(i / (wps.length - 1)));
  });

  it("interpolates between ticks and clamps outside", () => {
    expect(evenSpacing(0.55, wps)).toBeCloseTo(1.5 / 3);
    expect(evenSpacing(0, wps)).toBe(0);
    expect(evenSpacing(1.2, wps)).toBe(1);
  });
});
