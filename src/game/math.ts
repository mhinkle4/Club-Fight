import type { Vec2 } from "./types";

export function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function len2(v: Vec2) {
  return Math.hypot(v.x, v.z);
}

export function norm2(v: Vec2): Vec2 {
  const l = len2(v);
  if (l < 1e-6) return { x: 0, z: 0 };
  return { x: v.x / l, z: v.z / l };
}

export function add2(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, z: a.z + b.z };
}

export function mul2(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, z: v.z * s };
}

export function dist2(a: Vec2, b: Vec2) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function randRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export function pick<T>(arr: T[]) {
  return arr[(Math.random() * arr.length) | 0];
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

