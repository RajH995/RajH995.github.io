import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EVENTS } from "../src/flight/flightPlan";
import { MISSIONS } from "../src/data/missions";
import { PROFILE } from "../src/data/profile";

const publicDir = join(__dirname, "..", "public");
const allText = JSON.stringify({ MISSIONS, PROFILE });

describe("site content", () => {
  it("shows a 2028 graduation and no other class year", () => {
    expect(PROFILE.gradYear).toBe(2028);
    expect(allText).not.toMatch(/\b20(29|30)\b/);
    expect(allText).not.toMatch(/freshman|sophomore|high school/i);
  });

  it("puts every waypoint on a real flight event, in flight order, ending at the catch", () => {
    const s = MISSIONS.map((m) => EVENTS[m.event]);
    for (let i = 1; i < s.length; i++) expect(s[i]).toBeGreaterThan(s[i - 1]);
    expect(MISSIONS[MISSIONS.length - 1].event).toBe("catch");
  });

  it("gives every waypoint the fields a card needs", () => {
    const ids = new Set<string>();
    for (const m of MISSIONS) {
      expect(m.org && m.role && m.dates && m.summary && m.phase && m.phaseNote).toBeTruthy();
      expect(m.readouts.length).toBe(3);
      expect(ids.has(m.id)).toBe(false);
      ids.add(m.id);
    }
  });

  it("follows the resume bullet rule: no colons inside bullets", () => {
    for (const m of MISSIONS) for (const b of m.bullets) expect(b).not.toContain(":");
  });

  it("only references images and files that exist", () => {
    const files = [PROFILE.resume, PROFILE.headshot, PROFILE.offDuty.src, ...MISSIONS.flatMap((m) => (m.media ?? []).map((x) => x.src))];
    for (const f of files) expect(existsSync(join(publicDir, f)), f).toBe(true);
  });

  it("uses https for every external link", () => {
    const links = MISSIONS.flatMap((m) => m.links ?? []).map((l) => l.href);
    links.push(PROFILE.github);
    for (const l of links) expect(l).toMatch(/^https:\/\//);
  });
});
