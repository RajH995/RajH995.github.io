import { EVENTS, formatClock, telemetry } from "../flight/flightPlan";
import type { Media, Mission } from "../data/missions";
import { PROFILE, SKILLS } from "../data/profile";
import { externalLink, h } from "./dom";

/** Builds the scrollable story: hero, one section per waypoint, and the debrief. */

export function buildHero(): HTMLElement {
  const p = PROFILE;
  return h(
    "section",
    { class: "stop hero", id: "pad", "data-side": "left", "data-s": 0, "aria-label": "Introduction" },
    h(
      "div",
      { class: "hero__inner card" },
      h("p", { class: "kicker" }, h("span", { class: "dot" }), `Flight ${p.callsign} · ${p.school} ${p.program.split(" ")[0]} · Class of ${p.gradYear}`),
      h("h1", { class: "hero__name" }, h("span", {}, "Rajeev"), h("span", {}, "Hotlani")),
      h("p", { class: "hero__tag" }, p.tagline),
      h("p", { class: "hero__majors" }, p.majors.join("  ·  ")),
      h(
        "div",
        { class: "hero__cta" },
        externalLink(p.resume, "Resume ↗", "btn btn--primary"),
        externalLink(p.github, "GitHub ↗", "btn"),
        externalLink(`mailto:${p.email}`, "Email", "btn"),
      ),
      h(
        "figure",
        { class: "hero__photo" },
        h("img", { src: p.headshot, alt: `Portrait of ${p.name}`, width: 720, height: 900, loading: "eager" }),
        h("figcaption", {}, h("span", {}, "Crew"), h("b", {}, p.name)),
      ),
    ),
    h(
      "div",
      { class: "hero__launch", "aria-hidden": "true" },
      h("span", { class: "hero__count", id: "countdown" }, "T-00:00:10"),
      h("span", { class: "hero__hint" }, "Scroll to launch"),
      h("span", { class: "hero__chevron" }),
    ),
  );
}

export function buildMission(m: Mission, index: number, total: number): HTMLElement {
  const s = EVENTS[m.event];
  const clock = formatClock(telemetry(s).clock);
  const side = m.event === "catch" ? "left" : index % 2 === 0 ? "left" : "right";

  return h(
    "section",
    { class: `stop stop--${m.id}`, id: m.id, "data-side": side, "data-s": s, "aria-labelledby": `${m.id}-title` },
    h(
      "article",
      { class: "card mission" },
      h(
        "header",
        { class: "mission__phase" },
        h("span", { class: "mission__clock" }, clock),
        h("span", { class: "mission__name" }, m.phase),
        h("span", { class: "mission__index" }, `${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`),
      ),
      h("p", { class: "mission__note" }, m.phaseNote),
      h("h2", { class: "mission__org", id: `${m.id}-title` }, m.org),
      h("p", { class: "mission__role" }, h("span", {}, m.role), h("span", { class: "mission__dates" }, m.dates)),
      h("p", { class: "mission__summary" }, m.summary),
      h(
        "dl",
        { class: "readouts" },
        ...m.readouts.map((r) => h("div", { class: "readout" }, h("dt", {}, r.label), h("dd", {}, r.value))),
      ),
      m.bullets.length ? h("ul", { class: "mission__bullets" }, ...m.bullets.map((b) => h("li", {}, b))) : null,
      m.media?.length ? h("div", { class: `media media--${m.media.length}` }, ...m.media.map(buildMedia)) : null,
      h(
        "footer",
        { class: "mission__foot" },
        h("ul", { class: "tags", "aria-label": "Tools" }, ...m.tags.map((t) => h("li", {}, t))),
        m.links?.length ? h("div", { class: "mission__links" }, ...m.links.map((l) => externalLink(l.href, `${l.label} ↗`, "link"))) : null,
      ),
      m.event === "catch" ? h("div", { class: "stamp", id: "catch-stamp", "aria-hidden": "true" }, "Catch confirmed") : null,
    ),
  );
}

function buildMedia(m: Media): HTMLElement {
  const img = h("img", { src: m.src, alt: m.alt, loading: "lazy", decoding: "async" });
  const frame = h("button", { class: `media__frame media__frame--${m.kind ?? "photo"}`, type: "button", "data-full": m.href ?? m.src, "aria-label": `Enlarge: ${m.alt}` }, img);
  return h("figure", { class: `media__item media__item--${m.kind ?? "photo"}` }, frame, m.caption ? h("figcaption", {}, m.caption) : null);
}

export function buildDebrief(): HTMLElement {
  const p = PROFILE;
  return h(
    "section",
    { class: "debrief", id: "debrief", "aria-labelledby": "debrief-title" },
    h(
      "div",
      { class: "debrief__inner" },
      h("p", { class: "kicker" }, h("span", { class: "dot dot--green" }), "Vehicle safed · Post-flight"),
      h("h2", { class: "debrief__title", id: "debrief-title" }, "Debrief"),
      h(
        "div",
        { class: "debrief__grid" },
        h(
          "div",
          { class: "debrief__skills" },
          h("h3", {}, "Systems on board"),
          ...SKILLS.map((g) =>
            h("div", { class: "skillrow" }, h("span", { class: "skillrow__label" }, g.group), h("ul", { class: "tags" }, ...g.items.map((i) => h("li", {}, i)))),
          ),
        ),
        h(
          "aside",
          { class: "debrief__contact" },
          h("figure", { class: "debrief__photo" }, h("img", { src: "/img/yosemite.jpg", alt: "Rajeev at the base of a waterfall in Yosemite", loading: "lazy" }), h("figcaption", {}, "Off-nominal hours · Yosemite")),
          h("h3", {}, "Open a channel"),
          h("p", {}, `${p.school} · ${p.majors.join(", ")} · Class of ${p.gradYear}`),
          h(
            "div",
            { class: "contact__links" },
            externalLink(`mailto:${p.email}`, p.email, "contact__link"),
            externalLink(p.github, `github.com/${p.githubHandle}`, "contact__link"),
            externalLink(p.resume, "Resume (PDF)", "contact__link contact__link--primary"),
          ),
        ),
      ),
      h(
        "footer",
        { class: "site-foot" },
        h("span", {}, `© ${new Date().getFullYear()} ${p.name}`),
        h("span", {}, "Personal site. The vehicle art is my own illustration, not SpaceX's."),
        h("a", { href: "#pad", class: "link" }, "Relaunch ↑"),
      ),
    ),
  );
}
