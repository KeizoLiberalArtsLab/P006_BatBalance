export const CENTER_FRACTION = 0.75; // Measured from the hand: 1/4 down from the top.
export const CENTER_DISTANCE = 1.2 * CENTER_FRACTION;
export const LIMIT = 40 * Math.PI / 180;
export const STEP = 1 / 240;
export const RANGE = 1.4;
export const INITIAL_ANGLE = 2 * Math.PI / 180;
export function createState() {
  return { x: 0, v: 0, angle: INITIAL_ANGLE, omega: 0, time: 0, fallen: false };
}
export const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
// Point-mass approximation at the center of mass, 0.9 m above the support.
// Positive angle means leaning right. Accelerating the support right initially rotates the rod leftward.
export function advance(s, target, dt = STEP) {
  if (s.fallen) return s;
  target = clamp(target, -RANGE, RANGE);
  const aCommand = clamp(100 * (target - s.x) - 20 * s.v, -16, 16);
  let v = clamp(s.v + aCommand * dt, -2.8, 2.8);
  let x = s.x + v * dt;
  if (x < -RANGE || x > RANGE) { x = clamp(x, -RANGE, RANGE); v = 0; }
  const a = (v - s.v) / dt;
  const alpha = (9.81 * Math.sin(s.angle) - a * Math.cos(s.angle)) / CENTER_DISTANCE;
  const omega = s.omega + alpha * dt;
  const angle = s.angle + omega * dt;
  if (Math.abs(angle) >= LIMIT) {
    const fraction = clamp((Math.sign(angle) * LIMIT - s.angle) / (angle - s.angle), 0, 1);
    return { x: s.x + (x - s.x) * fraction, v: s.v + (v - s.v) * fraction,
      angle: Math.sign(angle) * LIMIT, omega, time: s.time + dt * fraction, fallen: true };
  }
  return { x, v, angle, omega, time: s.time + dt, fallen: false };
}
