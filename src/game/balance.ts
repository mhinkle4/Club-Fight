import type { Difficulty } from "./types";

export type Balance = {
  arenaRadius: number;
  playerRadius: number;
  playerSpeed: number;
  dashSpeed: number;
  dashCost: number; // energy
  dashRegenPerSec: number;
  enemyRadius: number;
  enemySpeedMin: number;
  enemySpeedMax: number;
  enemySpawnPerSecBase: number;
  enemySpawnPerSecRamp: number; // increases with time
  collectibleRadius: number;
  collectibleSpawnPerSec: number;
  heartIFramesMs: number;
};

export function getBalance(difficulty: Difficulty): Balance {
  switch (difficulty) {
    case "Chill":
      return {
        arenaRadius: 10.5,
        playerRadius: 0.55,
        playerSpeed: 6.2,
        dashSpeed: 12.5,
        dashCost: 28,
        dashRegenPerSec: 22,
        enemyRadius: 0.55,
        enemySpeedMin: 3.1,
        enemySpeedMax: 5.2,
        enemySpawnPerSecBase: 0.75,
        enemySpawnPerSecRamp: 0.012,
        collectibleRadius: 0.4,
        collectibleSpawnPerSec: 0.55,
        heartIFramesMs: 900,
      };
    case "Nightmare":
      return {
        arenaRadius: 10.5,
        playerRadius: 0.55,
        playerSpeed: 6.6,
        dashSpeed: 13.5,
        dashCost: 34,
        dashRegenPerSec: 18,
        enemyRadius: 0.6,
        enemySpeedMin: 4.3,
        enemySpeedMax: 7.8,
        enemySpawnPerSecBase: 1.15,
        enemySpawnPerSecRamp: 0.022,
        collectibleRadius: 0.4,
        collectibleSpawnPerSec: 0.45,
        heartIFramesMs: 750,
      };
    case "Standard":
    default:
      return {
        arenaRadius: 10.5,
        playerRadius: 0.55,
        playerSpeed: 6.4,
        dashSpeed: 13.0,
        dashCost: 30,
        dashRegenPerSec: 20,
        enemyRadius: 0.58,
        enemySpeedMin: 3.7,
        enemySpeedMax: 6.4,
        enemySpawnPerSecBase: 0.95,
        enemySpawnPerSecRamp: 0.017,
        collectibleRadius: 0.4,
        collectibleSpawnPerSec: 0.5,
        heartIFramesMs: 850,
      };
  }
}

