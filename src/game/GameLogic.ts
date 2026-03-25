import type { Balance } from "./balance";
import type { Collectible, Spawned, Vec2 } from "./types";
import { clamp, dist2, norm2, randRange, uid } from "./math";

export type LogicState = {
  player: {
    pos: Vec2;
    vel: Vec2;
    hearts: number;
    energy: number; // 0..100
    iframesUntilMs: number;
  };
  score: number;
  elapsedMs: number;
  enemies: Spawned[];
  collectibles: Collectible[];
  spawnAccEnemy: number;
  spawnAccCollect: number;
  over: boolean;
};

export function makeInitialState(b: Balance): LogicState {
  return {
    player: {
      pos: { x: 0, z: 0 },
      vel: { x: 0, z: 0 },
      hearts: 3,
      energy: 100,
      iframesUntilMs: 0,
    },
    score: 0,
    elapsedMs: 0,
    enemies: [],
    collectibles: [],
    spawnAccEnemy: 0,
    spawnAccCollect: 0,
    over: false,
  };
}

function clampToArena(pos: Vec2, arenaRadius: number, playerRadius: number): Vec2 {
  const r = arenaRadius - playerRadius;
  const d = Math.hypot(pos.x, pos.z);
  if (d <= r || d < 1e-6) return pos;
  const s = r / d;
  return { x: pos.x * s, z: pos.z * s };
}

function spawnFromEdge(arenaRadius: number, margin = 0.5): Vec2 {
  const a = Math.random() * Math.PI * 2;
  const r = arenaRadius + margin;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r };
}

export type Input = {
  move: Vec2; // desired direction
  dash: boolean;
};

export type Events = {
  hit: boolean;
  collected: number; // value
  dashed: boolean;
};

export function step(state: LogicState, input: Input, dtMs: number, b: Balance): { state: LogicState; events: Events } {
  const dt = dtMs / 1000;
  const next: LogicState = {
    ...state,
    elapsedMs: state.elapsedMs + dtMs,
    player: { ...state.player },
    enemies: state.enemies.slice(),
    collectibles: state.collectibles.slice(),
  };

  const events: Events = { hit: false, collected: 0, dashed: false };

  // regen energy
  next.player.energy = clamp(next.player.energy + b.dashRegenPerSec * dt, 0, 100);

  // move
  const dir = norm2(input.move);
  const wantsDash = input.dash && next.player.energy >= b.dashCost && next.player.iframesUntilMs <= next.elapsedMs;
  const speed = wantsDash ? b.dashSpeed : b.playerSpeed;
  if (wantsDash) {
    next.player.energy = clamp(next.player.energy - b.dashCost, 0, 100);
    events.dashed = true;
  }

  next.player.vel = { x: dir.x * speed, z: dir.z * speed };
  next.player.pos = clampToArena(
    { x: next.player.pos.x + next.player.vel.x * dt, z: next.player.pos.z + next.player.vel.z * dt },
    b.arenaRadius,
    b.playerRadius
  );

  // spawn enemies (ramps with time)
  const timeSec = next.elapsedMs / 1000;
  const spawnRate = b.enemySpawnPerSecBase + b.enemySpawnPerSecRamp * timeSec;
  next.spawnAccEnemy += spawnRate * dt;
  while (next.spawnAccEnemy >= 1) {
    next.spawnAccEnemy -= 1;
    const pos = spawnFromEdge(b.arenaRadius, 1.1);
    const toPlayer = norm2({ x: next.player.pos.x - pos.x, z: next.player.pos.z - pos.z });
    const sp = randRange(b.enemySpeedMin, b.enemySpeedMax);
    next.enemies.push({ id: uid("e"), pos, vel: { x: toPlayer.x * sp, z: toPlayer.z * sp }, r: b.enemyRadius });
  }

  // spawn collectibles
  next.spawnAccCollect += b.collectibleSpawnPerSec * dt;
  while (next.spawnAccCollect >= 1) {
    next.spawnAccCollect -= 1;
    const pos: Vec2 = { x: randRange(-b.arenaRadius * 0.75, b.arenaRadius * 0.75), z: randRange(-b.arenaRadius * 0.75, b.arenaRadius * 0.75) };
    const safe = dist2(pos, next.player.pos) > 2.0;
    if (!safe) continue;
    next.collectibles.push({ id: uid("c"), pos, r: b.collectibleRadius, value: 10 });
  }

  // move enemies
  for (const e of next.enemies) {
    e.pos = { x: e.pos.x + e.vel.x * dt, z: e.pos.z + e.vel.z * dt };
  }

  // cull far enemies
  next.enemies = next.enemies.filter((e) => Math.hypot(e.pos.x, e.pos.z) < b.arenaRadius + 5);

  // collisions
  const canBeHit = next.player.iframesUntilMs <= next.elapsedMs;
  if (canBeHit) {
    for (const e of next.enemies) {
      const hit = dist2(e.pos, next.player.pos) <= e.r + b.playerRadius;
      if (hit) {
        next.player.hearts = Math.max(0, next.player.hearts - 1);
        next.player.iframesUntilMs = next.elapsedMs + b.heartIFramesMs;
        events.hit = true;
        break;
      }
    }
  }

  // collectibles
  const remaining: Collectible[] = [];
  for (const c of next.collectibles) {
    const got = dist2(c.pos, next.player.pos) <= c.r + b.playerRadius;
    if (got) {
      next.score += c.value;
      next.player.energy = clamp(next.player.energy + 18, 0, 100);
      events.collected += c.value;
    } else {
      remaining.push(c);
    }
  }
  next.collectibles = remaining;

  // passive score over time (smooth across frame rates)
  next.score += dt * 10;

  if (next.player.hearts <= 0) next.over = true;

  return { state: next, events };
}

