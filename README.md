# Flight RH-28

Rajeev Hotlani's portfolio: a scroll-driven launch-to-catch flight where every
point on the trajectory is an experience or project. UC Berkeley M.E.T.
(EECS, Aerospace Engineering, Business), Class of 2028.

Live at **https://rajh995.github.io**

## How it works

- `src/flight/` is the pure flight model: an arc-length Catmull-Rom
  `trajectory`, the `flightPlan` (events, engine and attitude schedule,
  HUD telemetry), and `progress` (scroll offset to flight progress, easing to
  a stop at each waypoint).
- `src/render/` draws a frame on a single canvas for a given progress `s`:
  sky and planet limb, ground and tower, vehicle and plumes, reentry plasma.
  Everything except smoke and shake is a function of `s`, so scrolling back
  and forth always looks right.
- `src/data/` holds all content. Edit `missions.ts` to change a waypoint;
  `profile.ts` for name, links and skills. Facts come from the 2028 resume.
- `src/ui/` builds the cards, HUD, timeline and minimap.

Keys: scroll to fly, `←` / `→` (or `j` / `k`) jump between waypoints.

## Develop

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # flight math + content rules
pnpm build
```

Pushing to `main` runs the tests, builds, and deploys to GitHub Pages
(`.github/workflows/deploy.yml`).

Personal site. The vehicle art is an original illustration, not SpaceX's.
