// Timeline for "The Emu War" hook. 30 fps, every reaction timed to audio/lines.json (voice line starts/ends).
export const FPS = 30, TOTAL = 396;
export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type Shot = { id: number; a: number; b: number; light: "day" | "golden"; cInf: number; az?: number; el?: number };
export const SHOTS: Shot[] = [
  { id: 1, a: 0, b: 106, light: "day", cInf: 13, az: 120, el: 42 },     // "In 1932, Australia went to war with birds."
  { id: 2, a: 106, b: 158, light: "day", cInf: 3, az: 130, el: 40 },    // "Twenty thousand emus."
  { id: 3, a: 158, b: 263, light: "day", cInf: 9, az: 115, el: 45 },    // "The army brought two machine guns, and ten thousand bullets."
  { id: 4, a: 263, b: 321, light: "day", cInf: 8, az: 110, el: 45 },    // "The emus brought legs."
  { id: 5, a: 321, b: TOTAL, light: "golden", cInf: 9, az: 12, el: 9 }, // "And the emus won."
];
export const T = { birds: 88, pop: 110, gun1: 190, gun2: 201, fire: 219, legs: 291, hat: 345 };
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (6 * t - 15) + 10); };
export const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 4;
export const back = (x: number) => { const t = clamp01(x) - 1; return 1 + 2.9 * t * t * t + 1.9 * t * t; };
const L = (a: number, b: number, t: number) => a + (b - a) * t;
const L3 = (a: V3, b: V3, t: number): V3 => [L(a[0], b[0], t), L(a[1], b[1], t), L(a[2], b[2], t)];
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** impact kick: flips sign each frame, decays over 7 f */
const kick = (f: number, at: number, amp: number) => { const k = f - at; return k >= 0 && k < 7 ? amp * (1 - k / 7) ** 1.5 * (k % 2 ? -1 : 1) : 0; };
export const EMU_V = 13.5; // m/s, about 48 km/h: real emu sprint speed
export const runX = (f: number) => ((f - 263) / FPS) * EMU_V;
export const camAt = (f: number): Cam => {
  const s = shotAt(f), k = f - s.a;
  if (s.id === 1) {
    const u = k / 84, e = easeOut((f - 85) / 11), hold = clamp01((f - 90) / 16);
    const pos = L3([0.25, 1.5, L(4.5, 3.6, u)], [0.5, 1.78, L(2.15, 1.9, hold)], e), look = L3([0.12, L(1.3, 1.45, u), 0], [0.43, 1.7, 0], e);
    return { pos, look, fov: 40, roll: L(-0.035, 0.07, e) + kick(f, T.birds, 0.018) };
  }
  if (s.id === 2) {
    const u = smooth(k / 44);
    return { pos: [0, L(1.75, 7.6, u), L(2.35, 9.4, u)], look: [0, L(1.6, 0.6, u), L(-0.4, -14, u)], fov: L(42, 48, u), roll: L(0.05, 0, u) };
  }
  if (s.id === 3) {
    const u = k / 60, e = easeOut((f - T.fire + 2) / 14), fi = f >= T.fire ? 1 : 0;
    const pos = L3([L(1.2, 0.9, u), 1.75, L(7.0, 6.4, u)], [L(4.4, 4.1, clamp01((f - T.fire) / 44)), 1.15, L(5.7, 5.2, clamp01((f - T.fire) / 44))], e);
    const look = L3([0.42, 1.1, 0], [0.92, 1.15, -0.1], e), j = fi * (f % 2 ? 1 : -1);
    return { pos, look: [look[0], look[1] + 0.014 * j, look[2]], fov: 42, roll: L(0.03, -0.075, e) + kick(f, T.gun1, 0.02) + kick(f, T.gun2, 0.02) + 0.005 * j };
  }
  if (s.id === 4) {
    const x = runX(f), e = easeOut((f - T.legs + 2) / 11), u = k / 58;
    const pos = L3([x + L(1.7, 0.7, u), 1.35, 5.4], [x + 0.75, 0.5, L(3.35, 3.0, clamp01((f - T.legs) / 28))], e), look = L3([x - 0.15, 1.12, 0], [x + 0.02, 0.66, 0], e);
    return { pos, look, fov: 42, roll: L(0.05, -0.06, e) };
  }
  const e = easeOut((f - T.hat + 3) / 13), u = k / 24;
  const pos = L3([-0.55, 1.15, L(4.1, 3.7, u)], [0.42, 1.5, L(4.4, 3.6, clamp01((f - T.hat) / 38))], e), look = L3([-0.62, 1.2, 0], [0.24, 1.62, 0], e);
  return { pos, look, fov: 42, roll: L(0.045, -0.03, e) + kick(f, T.hat + 3, 0.014) };
};
export const focusAt = (f: number): V3 => { const s = shotAt(f); return s.id === 4 ? [runX(f), 1, 0] : s.id === 2 ? [0, 1.5, 0] : camAt(f).look; };
