import { VEHICLE } from "../flight/flightPlan";

/**
 * Vehicle art, drawn in a local frame: units are metres, the origin is the
 * part's centre, and the nose points toward -y. The caller translates,
 * rotates, and scales the context first. Original stylized art, not a copy of
 * any real vehicle's drawings.
 */

const W = VEHICLE.width;

function steel(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createLinearGradient(-W / 2, 0, W / 2, 0);
  g.addColorStop(0, "#1b1d22"); // heat-shield side
  g.addColorStop(0.42, "#22252b");
  g.addColorStop(0.47, "#7d858f");
  g.addColorStop(0.62, "#e9edf1");
  g.addColorStop(0.78, "#b9c0c8");
  g.addColorStop(0.93, "#ffb487"); // sunrise rim light
  g.addColorStop(1, "#6d727b");
  return g;
}

export function drawShip(ctx: CanvasRenderingContext2D, px: number): void {
  const L = VEHICLE.shipLength;
  const top = -L / 2;
  const bot = L / 2;
  const nose = 17;

  // aft flaps (behind body)
  ctx.fillStyle = "#2a2d34";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo((side * W) / 2, bot - 15);
    ctx.lineTo(side * (W / 2 + 4.2), bot - 11);
    ctx.lineTo(side * (W / 2 + 4.2), bot - 1.5);
    ctx.lineTo((side * W) / 2, bot - 1);
    ctx.closePath();
    ctx.fill();
  }
  // forward flaps
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo((side * W) / 2 - side * 0.6, top + 7);
    ctx.lineTo(side * (W / 2 + 2.6), top + 10);
    ctx.lineTo(side * (W / 2 + 2.6), top + 15.5);
    ctx.lineTo((side * W) / 2, top + 16);
    ctx.closePath();
    ctx.fill();
  }

  // body + ogive nose
  ctx.fillStyle = steel(ctx);
  ctx.beginPath();
  ctx.moveTo(-W / 2, bot);
  ctx.lineTo(-W / 2, top + nose);
  ctx.bezierCurveTo(-W / 2, top + nose * 0.45, -W * 0.22, top + 1.2, 0, top);
  ctx.bezierCurveTo(W * 0.22, top + 1.2, W / 2, top + nose * 0.45, W / 2, top + nose);
  ctx.lineTo(W / 2, bot);
  ctx.closePath();
  ctx.fill();

  // tile seam pattern on the heat-shield side
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = px;
  for (let y = top + 3; y < bot; y += 1.6) {
    ctx.beginPath();
    ctx.moveTo(-W / 2, y);
    ctx.lineTo(-W * 0.06, y + 0.4);
    ctx.stroke();
  }
  // weld rings
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  for (let y = top + nose + 3; y < bot; y += 4.2) {
    ctx.beginPath();
    ctx.moveTo(-W / 2, y);
    ctx.lineTo(W / 2, y);
    ctx.stroke();
  }
  ctx.restore();

  // engine skirt and bells
  ctx.fillStyle = "#101114";
  ctx.fillRect(-W / 2 + 0.4, bot - 0.6, W - 0.8, 1.2);
  for (const x of [-2.6, 0, 2.6]) {
    ctx.beginPath();
    ctx.moveTo(x - 0.8, bot + 0.4);
    ctx.lineTo(x + 0.8, bot + 0.4);
    ctx.lineTo(x + 1.15, bot + 2.4);
    ctx.lineTo(x - 1.15, bot + 2.4);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawBooster(ctx: CanvasRenderingContext2D, px: number, gridFinsOut = 1): void {
  const L = VEHICLE.boosterLength;
  const top = -L / 2;
  const bot = L / 2;

  // grid fins
  ctx.strokeStyle = "#3a3e46";
  ctx.lineWidth = Math.max(px, 0.25);
  for (const side of [-1, 1]) {
    const x0 = (side * W) / 2;
    const x1 = side * (W / 2 + 3.4 * gridFinsOut);
    ctx.fillStyle = "#24272e";
    ctx.fillRect(Math.min(x0, x1), top + 5, Math.abs(x1 - x0), 4.2);
    ctx.beginPath();
    for (let i = 1; i < 4; i++) {
      const x = x0 + ((x1 - x0) / 4) * i;
      ctx.moveTo(x, top + 5);
      ctx.lineTo(x, top + 9.2);
    }
    ctx.moveTo(x0, top + 7.1);
    ctx.lineTo(x1, top + 7.1);
    ctx.stroke();
  }

  // body
  ctx.fillStyle = steel(ctx);
  ctx.fillRect(-W / 2, top, W, L);

  // hot-staging ring with vents
  ctx.fillStyle = "#17191d";
  ctx.fillRect(-W / 2, top, W, 3.2);
  ctx.fillStyle = "#3b3f47";
  for (let x = -W / 2 + 0.6; x < W / 2 - 0.6; x += 1.3) ctx.fillRect(x, top + 0.8, 0.6, 1.6);

  // chines and rings
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  ctx.lineWidth = px;
  for (let y = top + 8; y < bot; y += 4.4) {
    ctx.beginPath();
    ctx.moveTo(-W / 2, y);
    ctx.lineTo(W / 2, y);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(20,22,26,0.7)";
  ctx.fillRect(W / 2 - 1.1, top + 12, 0.6, L - 18);

  // engine section
  ctx.fillStyle = "#121317";
  ctx.fillRect(-W / 2, bot - 4, W, 4);
  for (let x = -3.6; x <= 3.6; x += 1.8) {
    ctx.beginPath();
    ctx.moveTo(x - 0.6, bot);
    ctx.lineTo(x + 0.6, bot);
    ctx.lineTo(x + 0.85, bot + 1.8);
    ctx.lineTo(x - 0.85, bot + 1.8);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * Engine plume below a base at local y = base. Tight and diamond-studded in
 * the atmosphere, wide and faint in vacuum.
 */
export function drawPlume(
  ctx: CanvasRenderingContext2D,
  base: number,
  width: number,
  throttle: number,
  vacuum: number,
  time: number,
  power = 1,
): void {
  if (throttle <= 0.01) return;
  const flicker = 1 + 0.07 * Math.sin(time * 31) + 0.05 * Math.sin(time * 57 + 1.3) + 0.03 * Math.sin(time * 91);
  const len = (34 + 30 * power) * throttle * flicker * (1 + vacuum * 0.5);
  const spread = width * (0.55 + vacuum * 2.1);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  // outer glow
  const glow = ctx.createRadialGradient(0, base + len * 0.3, 0, 0, base + len * 0.3, len * 0.9);
  glow.addColorStop(0, `rgba(255,150,60,${0.42 * throttle * (1 - vacuum * 0.4)})`);
  glow.addColorStop(0.5, `rgba(255,90,40,${0.14 * throttle})`);
  glow.addColorStop(1, "rgba(255,60,30,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, base + len * 0.35, spread * 1.6 + width * 0.6, len * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  // core
  const core = ctx.createLinearGradient(0, base, 0, base + len);
  core.addColorStop(0, `rgba(255,252,235,${0.98 * throttle})`);
  core.addColorStop(0.12, `rgba(255,226,150,${0.9 * throttle})`);
  core.addColorStop(0.45, `rgba(255,140,50,${0.55 * throttle * (1 - vacuum * 0.5)})`);
  core.addColorStop(1, "rgba(255,90,40,0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(-width * 0.42, base);
  ctx.quadraticCurveTo(-spread, base + len * 0.35, -spread * (0.25 + vacuum * 0.7), base + len);
  ctx.lineTo(spread * (0.25 + vacuum * 0.7), base + len);
  ctx.quadraticCurveTo(spread, base + len * 0.35, width * 0.42, base);
  ctx.closePath();
  ctx.fill();

  // shock diamonds, only in thick air
  const diamonds = (1 - vacuum) * throttle;
  if (diamonds > 0.05) {
    for (let i = 0; i < 4; i++) {
      const y = base + 4 + i * (len * 0.13);
      const r = width * (0.32 - i * 0.05);
      ctx.fillStyle = `rgba(255,250,230,${0.5 * diamonds * (1 - i * 0.2)})`;
      ctx.beginPath();
      ctx.ellipse(0, y, r, r * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Reentry plasma: a white-hot shock layer along the heat shield (local -x)
 * and a glowing wake streaming behind the ship. `travel` is the direction of
 * motion in the local frame.
 */
export function drawPlasma(
  ctx: CanvasRenderingContext2D,
  intensity: number,
  travel: { x: number; y: number },
  time: number,
  layer: "wake" | "shock",
): void {
  if (intensity <= 0.01) return;
  const L = VEHICLE.shipLength;
  const half = L / 2;
  const belly = -W / 2 - 0.4;
  const back = { x: -travel.x, y: -travel.y };
  const I = intensity;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  if (layer === "shock") {
    drawShockLayer(ctx, I, belly, half, travel, time);
    ctx.restore();
    return;
  }

  // wake: a widening sheet of glowing gas behind the ship
  const wake = L * (1.7 + 0.15 * Math.sin(time * 9)) * I;
  const spread = { x: -back.y * 0.35 * wake, y: back.x * 0.35 * wake };
  const a = { x: belly, y: -half + 3 };
  const b = { x: belly, y: half - 2 };
  const g = ctx.createLinearGradient(belly, 0, belly + back.x * wake, back.y * wake);
  g.addColorStop(0, `rgba(255,170,110,${0.5 * I})`);
  g.addColorStop(0.35, `rgba(255,70,120,${0.22 * I})`);
  g.addColorStop(1, "rgba(150,40,220,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(b.x + back.x * wake + spread.x, b.y + back.y * wake + spread.y);
  ctx.lineTo(a.x + back.x * wake - spread.x, a.y + back.y * wake - spread.y);
  ctx.closePath();
  ctx.fill();

  // flickering streams inside the wake
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const f = (i + 0.5) / 9;
    const y0 = -half + 4 + (L - 7) * f;
    const len = wake * (0.55 + 0.45 * Math.abs(Math.sin(time * (5 + i) + i * 2.1)));
    ctx.strokeStyle = `rgba(255,${150 + ((i * 23) % 80)},${120 + ((i * 41) % 70)},${0.28 * I})`;
    ctx.lineWidth = 0.7 + (i % 3) * 0.45;
    ctx.beginPath();
    ctx.moveTo(belly, y0);
    ctx.lineTo(belly + back.x * len + spread.x * (f - 0.5) * 0.6, y0 + back.y * len + spread.y * (f - 0.5) * 0.6);
    ctx.stroke();
  }

  ctx.restore();
}

/** The white-hot layer on the windward side, drawn over the hull. */
function drawShockLayer(
  ctx: CanvasRenderingContext2D,
  I: number,
  belly: number,
  half: number,
  travel: { x: number; y: number },
  time: number,
) {
  // compressed air glowing just ahead of the heat shield
  const cx = belly + travel.x * 2.2;
  const cy = travel.y * 2.2;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, half * 1.25);
  glow.addColorStop(0, `rgba(255,240,222,${0.7 * I})`);
  glow.addColorStop(0.16, `rgba(255,150,85,${0.5 * I})`);
  glow.addColorStop(0.45, `rgba(255,60,90,${0.18 * I})`);
  glow.addColorStop(1, "rgba(200,40,160,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 13 + Math.sin(time * 13) * 0.8, half * 1.25, 0, 0, Math.PI * 2);
  ctx.fill();

  const layers: [number, number, string][] = [
    [5, 0.3, "255,90,60"],
    [2.6, 0.55, "255,170,110"],
    [1.1, 0.95, "255,248,236"],
  ];
  ctx.lineCap = "round";
  for (const [width, alpha, rgb] of layers) {
    ctx.strokeStyle = `rgba(${rgb},${alpha * I})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(belly + 1.5, -half + 2.5);
    ctx.quadraticCurveTo(belly - 0.6, -half + 8, belly, -half + 14);
    ctx.lineTo(belly, half - 1);
    ctx.stroke();
  }
}

/** Short cold-gas thruster puffs near the nose while coasting. */
export function drawRcs(ctx: CanvasRenderingContext2D, amount: number, time: number): void {
  if (amount <= 0.01) return;
  const cycle = (time % 2.6) / 2.6;
  if (cycle > 0.16) return;
  const k = cycle / 0.16;
  const side = Math.floor(time / 2.6) % 2 === 0 ? -1 : 1;
  const top = -VEHICLE.shipLength / 2;
  ctx.save();
  const x = side * (W / 2 + 1 + k * 7);
  const g = ctx.createRadialGradient(x, top + 9, 0, x, top + 9, 2 + k * 5);
  g.addColorStop(0, `rgba(230,240,255,${0.75 * (1 - k) * amount})`);
  g.addColorStop(1, "rgba(230,240,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, top + 9, 2 + k * 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
