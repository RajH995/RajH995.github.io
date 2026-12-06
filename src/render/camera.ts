import { clamp, type Vec2 } from "../flight/math";

/**
 * A tracking camera: it locks onto a world point (the ship) and places it at
 * an anchor on screen. World y points up; screen y points down.
 */
export class Camera {
  focus: Vec2 = { x: 0, y: 0 };
  /** pixels per metre */
  scale = 1;
  /** where the focus point sits on screen, in pixels */
  anchor: Vec2 = { x: 0, y: 0 };
  shake: Vec2 = { x: 0, y: 0 };

  toScreen(p: Vec2): Vec2 {
    return {
      x: this.anchor.x + (p.x - this.focus.x) * this.scale + this.shake.x,
      y: this.anchor.y - (p.y - this.focus.y) * this.scale + this.shake.y,
    };
  }

  /** Vertical metres in view: tight on the pad, wide in space. */
  static viewSpan(altitude: number): number {
    return clamp(altitude * 2.4 + 40, 320, 5600);
  }
}
