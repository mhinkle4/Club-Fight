export type Vec2 = { x: number; z: number };

export type GameMode = "menu" | "playing" | "paused" | "levelup" | "gameover";

export type Difficulty = "Chill" | "Standard" | "Nightmare";

export type Settings = {
  reduceMotion: boolean;
  sound: boolean;
};

export type RunStats = {
  score: number;
  bestScore: number;
  timeAliveMs: number;
  energy: number; // 0..3 dash charges
  hearts: number; // 0..3
  maxHearts: number;
};

export type Spawned = {
  id: string;
  kind: "normal" | "chaser";
  pos: Vec2;
  vel: Vec2;
  speed: number;
  r: number;
  hp: number;
};

export type Collectible = {
  id: string;
  pos: Vec2;
  r: number;
  value: number;
};

export type Projectile = {
  id: string;
  pos: Vec2;
  vel: Vec2;
  r: number;
  ttlMs: number;
};

export type Coin = {
  id: string;
  pos: Vec2;
  r: number;
  value: number;
};

