import type { Put } from "./main";
import { TABLE, NIGHTSTAND } from "./house";
type V = [number, number, number];
type B = { at: V; c: V; r: number };
export type Shot = { pos: V; look: V; fov: number; roll?: number; light: "day" | "night" | "bulb" | "golden"; dir?: V; b0?: B; b1?: B; cB?: number; bulbOn?: boolean; focus?: V; blur?: number; shake?: number;
  room?: "dining" | "bedroom"; /** street door angle (radians, negative = open inward) */ door?: number; /** Lolo smiles in his photo, 0..1 */ smile?: number; /** false hides every chair (shots by the door) */ chairs?: boolean; /** third chair pulled out, 0..1 */ seat?: number; /** rain heard/seen from outside */ /** seconds, drives the rain */ t?: number; cast: Put[] };
const X = 20; // bedroom offset
const LAMP: B = { at: [-0.05, 1.9, 0.5], c: [0.85, 0.56, 0.26], r: 3.6 };
const dinner = { light: "bulb" as const, bulbOn: true, b0: LAMP, dir: [-0.1, 1, 0.5] as V };
// seated behind the table (the cloth hides the legs): floor offset per character
const SL = 0.03, SB = -0.06, SR = -0.17, ZS = -0.3;
const meal = (x: number, v = 1): Put => ({ who: "art", art: { k: "meal", v }, at: [x, TABLE, 0.42], s: 0.62 });
const glass = (x: number): Put => ({ who: "art", art: { k: "glass" }, at: [x, TABLE, 0.5], s: 0.75 });
export const SHOTS: Record<string, Shot> = {
  hook: { room: "bedroom", light: "night", dir: [-0.7, 0.9, -0.5], pos: [X + 0.86, 1.0, 1.95], look: [X + 0.65, 0.97, -0.3], fov: 51, roll: -2, focus: [X + 0.9, 0.8, -0.05], blur: 7, b0: { at: [X + 0.74, 0.98, 0.2], c: [0.85, 1.35, 1.6], r: 1.35 }, t: 1.3, cast: [
    { who: "lola", at: [X + 0.22, 0.08, -0.36], blob: 0, pose: { turn: 0.55, tilt: 6, lean: 4, face: { look: [0.8, 0.75], lid: 0.2, mouth: "smile", brow: [-5, 1] }, L: [-62, 70], R: [-50, 78], frontL: true, frontR: true } },
    { who: "art", art: { k: "note" }, glow: true, at: [X + 0.8, NIGHTSTAND, 0.03], s: 0.27 } ] },
  lola: { room: "bedroom", light: "night", dir: [-0.7, 0.9, -0.5], pos: [X - 0.25, 1.12, 2.5], look: [X - 0.1, 1.02, -0.3], fov: 40, roll: 1, focus: [X - 0.2, 1.1, -0.3], blur: 7, b0: { at: [X + 0.62, 1.0, 0.05], c: [1.7, 1.0, 0.42], r: 2.3 }, b1: { at: [X - 0.2, 0.95, 0.15], c: [0.25, 0.45, 0.55], r: 1.1 }, cB: 0.7, t: 2.2, cast: [
    { who: "lola", at: [X - 0.24, 0.12, -0.3], blob: 0, pose: { turn: 0.12, tilt: -3, face: { look: [0.25, 0.85], lid: 0.36, mouth: "soft", brow: [-3, 2] }, item: "phone", L: [-58, 92], R: [-56, 104], frontL: true, frontR: true } } ] },
  reply: { room: "bedroom", light: "night", dir: [-0.5, 0.8, 0.9], pos: [X - 0.3, 1.25, 2.55], look: [X - 0.3, 1.25, 0], fov: 42, roll: -3, focus: [X - 0.3, 1.25, 0.8], blur: 12, t: 3, cast: [{ who: "art", art: { k: "chat" }, glow: true, at: [X - 0.3, 0.68, 0.8], s: 0.44 }] },
  plates: { ...dinner, pos: [0.04, 1.5, 4.2], look: [0, 1.12, 0], fov: 46, focus: [0, 1, 0.1], blur: 5, t: 4, cast: [
    { who: "bea", at: [-0.62, SB, ZS], blob: 0, pose: { turn: 0.5, face: { look: [0.95, 0.1], wide: 1.2, lid: 0, mouth: "wobble", brow: [-5, -3], sweat: true }, L: [-20, 150], R: [-20, 150] } },
    { who: "lola", at: [0.66, SL, ZS], blob: 0, pose: { turn: -0.4, lean: -3, face: { look: [-0.6, 0.6], lid: 0.3, mouth: "smile", brow: [-3, 1] }, item: "pitcher", R: [-36, 82], itemRot: -24, L: [-20, 150], frontR: true } },
    meal(-0.6), meal(0), meal(0.6), glass(-0.3), glass(0.3) ] },
  door: { light: "night", dir: [-0.4, 0.8, 1], pos: [1.1, 1.25, 2.6], look: [1.48, 1.08, -1.6], fov: 40, roll: -2, door: -1.75, focus: [1.55, 1.1, -1.5], blur: 6, b0: { at: [0.9, 1.9, -0.3], c: [1.0, 0.64, 0.3], r: 3.2 }, t: 5, cast: [
    { who: "rider", at: [1.56, 0, -1.78], pose: { helmet: true, wet: true, bag: true, turn: -0.2, tilt: 4, face: { look: [-0.5, 0.2], lid: 0.12, mouth: "wobble", brow: [-6, 2] }, item: "phone", R: [-34, 66], L: [24, 200], frontR: true } } ] },
  laugh: { ...dinner, pos: [0.04, 1.36, 3.35], look: [0.0, 1.16, -0.2], fov: 52, focus: [0, 1.2, -0.3], blur: 6, t: 6, cast: [
    { who: "bea", at: [-0.64, SB, ZS], blob: 0, pose: { turn: 0.45, tilt: -4, face: { squeeze: true, mouth: "laughcry", tears: 0.5, brow: [-4, 0] }, L: [-46, 20], R: [-20, 150], frontL: true } },
    { who: "rider", at: [0, SR, ZS], blob: 0, pose: { wet: true, towel: true, turn: 0.35, tilt: 5, face: { look: [0.7, 0.2], lid: 0.12, mouth: "laughcry", tears: 0.9, brow: [-6, 3] }, L: [-14, 150], R: [-14, 150] } },
    { who: "lola", at: [0.64, SL, ZS], blob: 0, pose: { turn: -0.5, tilt: -3, face: { look: [-0.8, 0], lid: 0.34, mouth: "laughcry", brow: [-4, 0] }, L: [64, 60], R: [-20, 150], frontL: true } },
    meal(-0.62), meal(0), meal(0.62) ] },
  kain: { ...dinner, smile: 1, pos: [0.02, 1.7, 4.2], look: [0.0, 1.27, -0.2], fov: 48, focus: [0, 1.2, -0.3], blur: 4, t: 7, cast: [
    { who: "rider", at: [-0.64, SR, ZS], blob: 0, pose: { towel: true, turn: 0.35, face: { squeeze: true, mouth: "smile", tears: 0.5, brow: [-4, 2] }, item: "spoon", R: [-20, 96], L: [-20, 150], frontR: true } },
    { who: "bea", at: [0.0, SB, ZS], blob: 0, pose: { turn: -0.3, face: { look: [-0.7, 0.2], lid: 0.2, mouth: "smile", brow: [-3, -1] }, L: [-20, 150], R: [-20, 150] } },
    { who: "lola", at: [0.64, SL, ZS], blob: 0, pose: { turn: -0.45, tilt: -4, face: { look: [-0.8, 0.1], lid: 0.36, mouth: "smile", brow: [-4, 1] }, L: [-30, 110], R: [-30, 110], frontL: true, frontR: true } },
    meal(-0.62, 0.5), meal(0, 0.35), meal(0.62), glass(-0.31), glass(0.31) ] },
};
