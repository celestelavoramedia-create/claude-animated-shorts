import type { Put } from "./main";
import { F } from "./dims";
type V = [number, number, number];
export type Shot = { pos: V; look: V; fov: number; roll?: number; light: "day" | "night" | "bulb" | "golden"; dir?: V; b0?: { at: V; c: V; r: number }; b1?: { at: V; c: V; r: number }; cB?: number; bulbOn?: boolean; focus?: V; blur?: number;
  front?: boolean; counter?: boolean; crates?: boolean; mess?: boolean; candle?: boolean; door?: number; roofShadow?: boolean; site?: boolean; lock?: number; shake?: number; flash?: number; dark?: number; cast: Put[] };
export const SHOTS: Record<string, Shot> = {
  store: { pos: [-2.6, 1.7, 13.2], look: [0.05, 2.25, 1.8], fov: 43, light: "day", cast: [{ who: "dog", at: [0.5, 0, 3.3], dog: { happy: true, look: [-0.5, 0] } }] },
  cast: { pos: [0.12, 1.15, 10.9], look: [0.0, 1.78, 2.2], fov: 41, light: "day", focus: [0, 1, 4.1], blur: 3.5, cast: [
    { who: "kuya", at: [1.05, 0, 3.85], pose: { turn: -0.4, face: { mouth: "soft", look: [-0.5, 0] }, L: [30, 200], R: [22, 210] } },
    { who: "mama", at: [0.05, 0, 4.15], pose: { face: { mouth: "smile", lid: 0.25 }, item: "plate", L: [-58, 108], R: [-58, 108], frontL: true, frontR: true } },
    { who: "mika", at: [-1.0, 0, 3.95], pose: { turn: 0.35, face: { mouth: "flat", look: [0.8, 0], lid: 0.4, brow: [1, -5] }, item: "pan", R: [34, 20], itemRot: 14, L: [44, 150] } },
    { who: "dog", at: [-0.48, 0, 4.9], dog: { happy: true, look: [0.3, -0.6] } } ] },
  hook: { pos: [-0.75, 0.8, -1.5], look: [0.66, 1.14, 1.4], fov: 60, roll: -3, light: "night", dir: [0.25, 0.62, 1], door: 1.9, focus: [0.75, 1, 0.5], blur: 7, cast: [{ who: "kuya", at: [0.62, F, 0.55], pose: { mask: true, legs: "walk", turn: -0.35, item: "sack", L: [34, 232], R: [34, 232], frontL: true, frontR: true, face: { look: [-0.9, 0.1], lid: 0.12, brow: [-2, 1] } } }] },
  mama: { pos: [0.24, 1.6, 2.95], look: [0.05, 1.24, -0.2], fov: 36, light: "night", front: false, counter: true, candle: true, b0: { at: [0.5, 1.35, 0.55], c: [2.3, 1.25, 0.5], r: 3.1 }, cB: 0.55, focus: [-0.15, 1.2, -0.3], blur: 11, cast: [{ who: "mama", at: [-0.16, F + 0.04, -0.3], pose: { turn: 0.45, tilt: 3, face: { look: [0.85, -0.1], lid: 0.3, brow: [-4, 3], mouth: "soft" }, item: "plate", L: [-44, 62], R: [-44, 62], frontL: true, frontR: true } }] },
  mika: { pos: [0.15, 0.78, 3.15], look: [-0.0, 0.8, 0.3], fov: 41, roll: 3, light: "night", dir: [0.9, 0.9, 0.8], front: false, crates: true, focus: [-0.05, 0.9, 0.5], blur: 10, cast: [{ who: "mika", at: [-0.12, F, 0.42], pose: { legs: "crouch", turn: 0.3, tilt: -4, face: { wide: 1.15, lid: 0, look: [0.9, -0.2], brow: [-4, 2], mouth: "wobble", sweat: true }, item: "pan", R: [40, -35], itemRot: 12, L: [30, 105] } }] },
  reunion: { pos: [0.1, 1.3, 5.3], look: [0.12, 1.12, 0], fov: 40, light: "bulb", bulbOn: true, front: false, mess: true, b0: { at: [0.1, 2.2, 0.5], c: [0.7, 0.47, 0.22], r: 3.4 }, focus: [0, 1, 0.7], blur: 5, roofShadow: false, cast: [
    { who: "mika", at: [0.98, F, -0.1], pose: { turn: -0.5, tilt: -5, face: { look: [-0.6, 0.6], mouth: "wobble", tears: 0.5, brow: [-6, 2], lid: 0.2 }, item: "pan", R: [30, 170], itemRot: 168, L: [-40, 20], frontL: true } },
    { who: "mama", at: [-0.62, F, 0.45], pose: { turn: 0.5, lean: 7, tilt: 4, face: { look: [0.7, 0.7], lid: 0.32, mouth: "smile", brow: [-4, 2], tears: 0.35 }, item: "plate", L: [-150, 112], R: [78, 112], frontL: true, frontR: true } },
    { who: "kuya", at: [0.42, F, 0.95], blob: 1.3, pose: { legs: "sit", turn: -0.4, tilt: -6, bump: true, face: { squeeze: true, mouth: "laughcry", tears: 1, brow: [-5, 3] }, L: [66, 66], R: [34, -140], frontL: true, frontR: true } } ] },
};
