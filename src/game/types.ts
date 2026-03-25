export type Vec2 = { x: number; z: number };

export type GameMode = "menu" | "playing" | "paused" | "gameover";

export type Difficulty = "Chill" | "Standard" | "Nightmare";

export type Settings = {
  difficulty: Difficulty;
  reduceMotion: boolean;
  sound: boolean;
};

export type RunStats = {
  score: number;
  bestScore: number;
  timeAliveMs: number;
  energy: number; // 0..100 used for dash
  hearts: number; // 0..3
};

export type Spawned = {
  id: string;
  pos: Vec2;
  vel: Vec2;
  r: number;
};

export type Collectible = {
  id: string;
  pos: Vec2;
  r: number;
  value: number;
};

