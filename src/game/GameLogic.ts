import type { Balance } from "./balance";
import type { Coin, Projectile, Spawned, Vec2 } from "./types";
import { clamp, dist2, len2, norm2, randRange, uid } from "./math";

export type LogicState = {
  player: {
    pos: Vec2;
    vel: Vec2;
    dashDir: Vec2;
    dashUntilMs: number;
    dashCharges: number;
    dashRegenAccMs: number;
    nextShotAtMs: number;
    burstShotsLeft: number;
    nextBurstShotAtMs: number;
    burstDir: Vec2;
    nextFullHealTier: number;
    hearts: number;
    maxHearts: number;
    iframesUntilMs: number;
  };
  score: number;
  elapsedMs: number;
  enemies: Spawned[];
  projectiles: Projectile[];
  coins: Coin[];
  spawnAccEnemy: number;
  spawnAccChaser: number;
  over: boolean;
};

export function makeInitialState(): LogicState {
  return {
    player: {
      pos: { x: 0, z: 0 },
      vel: { x: 0, z: 0 },
      dashDir: { x: 0, z: -1 },
      dashUntilMs: 0,
      dashCharges: 3,
      dashRegenAccMs: 0,
      nextShotAtMs: 0,
      burstShotsLeft: 0,
      nextBurstShotAtMs: 0,
      burstDir: { x: 0, z: -1 },
      nextFullHealTier: 1,
      hearts: 3,
      maxHearts: 3,
      iframesUntilMs: 0,
    },
    score: 0,
    elapsedMs: 0,
    enemies: [],
    projectiles: [],
    coins: [],
    spawnAccEnemy: 0,
    spawnAccChaser: 0,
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
  aim: Vec2; // desired shooting direction (arrow keys)
  dash: boolean;
  shoot: boolean;
};

export type RuntimeBuffs = {
  moveSpeedMul: number;
  fireRateMul: number;
  dashRegenMul: number;
  projectileDamage: number;
  homingShots: boolean;
  spreadShot: boolean;
  doubleShot: boolean;
};

export type Events = {
  hit: boolean;
  collected: number; // value
  dashed: boolean;
  shot: boolean;
};

export function step(
  state: LogicState,
  input: Input,
  dtMs: number,
  b: Balance,
  buffs: RuntimeBuffs
): { state: LogicState; events: Events } {
  const dt = dtMs / 1000;
  const dashDurationMs = 220;
  const dashDistanceBoost = 1.35;
  const next: LogicState = {
    ...state,
    elapsedMs: state.elapsedMs + dtMs,
    player: { ...state.player },
    enemies: state.enemies.slice(),
    projectiles: state.projectiles.slice(),
    coins: state.coins.slice(),
  };

  const events: Events = { hit: false, collected: 0, dashed: false, shot: false };

  // regen dash charges: +1 every 3 seconds while missing at least one
  const dashRegenMs = 3000 / Math.max(0.2, buffs.dashRegenMul);
  if (next.player.dashCharges < 3) {
    next.player.dashRegenAccMs += dtMs;
    while (next.player.dashRegenAccMs >= dashRegenMs && next.player.dashCharges < 3) {
      next.player.dashRegenAccMs -= dashRegenMs;
      next.player.dashCharges += 1;
    }
  } else {
    next.player.dashRegenAccMs = 0;
  }

  // move
  const dir = norm2(input.move);
  if (len2(dir) > 0) {
    // Keep last movement direction for default shooting direction.
    next.player.dashDir = dir;
  }
  const canStartDash = input.dash && next.player.dashCharges > 0 && next.player.dashUntilMs <= next.elapsedMs && len2(dir) > 0;
  if (canStartDash) {
    next.player.dashCharges = Math.max(0, next.player.dashCharges - 1);
    next.player.dashUntilMs = next.elapsedMs + dashDurationMs;
    next.player.dashDir = dir;
    // During the dodge window, player is invulnerable to enemy hits.
    next.player.iframesUntilMs = Math.max(next.player.iframesUntilMs, next.player.dashUntilMs);
    events.dashed = true;
  }

  const isDashing = next.player.dashUntilMs > next.elapsedMs;
  const moveDir = isDashing ? next.player.dashDir : dir;
  const speedBase = isDashing ? b.dashSpeed * dashDistanceBoost : b.playerSpeed;
  const speed = speedBase * buffs.moveSpeedMul;

  next.player.vel = { x: moveDir.x * speed, z: moveDir.z * speed };
  next.player.pos = clampToArena(
    { x: next.player.pos.x + next.player.vel.x * dt, z: next.player.pos.z + next.player.vel.z * dt },
    b.arenaRadius,
    b.playerRadius
  );

  // shooting
  const shotSpeed = 18;
  const spawnProjectile = (dir: Vec2, lateralOffset = 0) => {
    const side = norm2({ x: -dir.z, z: dir.x });
    next.projectiles.push({
      id: uid("p"),
      pos: { x: next.player.pos.x + side.x * lateralOffset, z: next.player.pos.z + side.z * lateralOffset },
      vel: { x: dir.x * shotSpeed, z: dir.z * shotSpeed },
      r: 0.22,
      ttlMs: 1200,
    });
  };
  const rotate = (v: Vec2, ang: number): Vec2 => {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return norm2({ x: v.x * c - v.z * s, z: v.x * s + v.z * c });
  };

  // queued follow-up bullet for double-shot burst
  if (next.player.burstShotsLeft > 0 && next.elapsedMs >= next.player.nextBurstShotAtMs) {
    spawnProjectile(next.player.burstDir);
    next.player.burstShotsLeft -= 1;
    if (next.player.burstShotsLeft > 0) next.player.nextBurstShotAtMs = next.elapsedMs + 90;
  }

  if (input.shoot && next.elapsedMs >= next.player.nextShotAtMs) {
    const aimDirInput = norm2(input.aim);
    const aimDir = len2(aimDirInput) > 0 ? aimDirInput : next.player.dashDir;
    next.player.nextShotAtMs = next.elapsedMs + 500 / Math.max(0.2, buffs.fireRateMul);
    spawnProjectile(aimDir);
    if (buffs.doubleShot) {
      next.player.burstShotsLeft = 1;
      next.player.nextBurstShotAtMs = next.elapsedMs + 90;
      next.player.burstDir = aimDir;
    }
    if (buffs.spreadShot) {
      spawnProjectile(rotate(aimDir, 0.22));
      spawnProjectile(rotate(aimDir, -0.22));
    }
    events.shot = true;
  }

  // spawn enemies (ramps by score every 500 points)
  const timeSec = next.elapsedMs / 1000;
  const difficultyTier = Math.floor(next.score / 500);
  const progressionScale = clamp(0.78 + difficultyTier * 0.12, 0.78, 2.4);
  const spawnRate = (b.enemySpawnPerSecBase + b.enemySpawnPerSecRamp * timeSec) * progressionScale;
  next.spawnAccEnemy += spawnRate * dt;
  while (next.spawnAccEnemy >= 1) {
    next.spawnAccEnemy -= 1;
    const pos = spawnFromEdge(b.arenaRadius, 1.1);
    const toPlayer = norm2({ x: next.player.pos.x - pos.x, z: next.player.pos.z - pos.z });
    const sp = randRange(b.enemySpeedMin, b.enemySpeedMax) * progressionScale;
    next.enemies.push({
      id: uid("e"),
      kind: "normal",
      pos,
      vel: { x: toPlayer.x * sp, z: toPlayer.z * sp },
      speed: sp,
      r: b.enemyRadius,
      hp: 1,
    });
  }

  // chasers unlock at 1000 score
  if (next.score >= 1000) {
    const chaserRate = 0.18 * progressionScale;
    next.spawnAccChaser += chaserRate * dt;
    while (next.spawnAccChaser >= 1) {
      next.spawnAccChaser -= 1;
      const pos = spawnFromEdge(b.arenaRadius, 1.2);
      const toPlayer = norm2({ x: next.player.pos.x - pos.x, z: next.player.pos.z - pos.z });
      const chaserSpeed = randRange(b.enemySpeedMin * 0.58, b.enemySpeedMax * 0.68) * progressionScale;
      next.enemies.push({
        id: uid("ch"),
        kind: "chaser",
        pos,
        vel: { x: toPlayer.x * chaserSpeed, z: toPlayer.z * chaserSpeed },
        speed: chaserSpeed,
        r: b.enemyRadius * 1.35,
        hp: 2,
      });
    }
  }

  // move enemies
  for (const e of next.enemies) {
    if (e.kind === "chaser") {
      const toPlayer = norm2({ x: next.player.pos.x - e.pos.x, z: next.player.pos.z - e.pos.z });
      e.vel = { x: toPlayer.x * e.speed, z: toPlayer.z * e.speed };
    }
    e.pos = { x: e.pos.x + e.vel.x * dt, z: e.pos.z + e.vel.z * dt };
  }

  // move projectiles
  for (const p of next.projectiles) {
    if (buffs.homingShots && next.enemies.length > 0) {
      let nearest: Spawned | null = null;
      let bestD = Number.POSITIVE_INFINITY;
      for (const e of next.enemies) {
        const d = dist2(p.pos, e.pos);
        if (d < bestD) {
          bestD = d;
          nearest = e;
        }
      }
      if (nearest) {
        const toTarget = norm2({ x: nearest.pos.x - p.pos.x, z: nearest.pos.z - p.pos.z });
        const current = norm2(p.vel);
        const turn = clamp(dt * 7.5, 0, 1);
        const mixed = norm2({ x: current.x * (1 - turn) + toTarget.x * turn, z: current.z * (1 - turn) + toTarget.z * turn });
        const speedMag = len2(p.vel);
        p.vel = { x: mixed.x * speedMag, z: mixed.z * speedMag };
      }
    }
    p.pos = { x: p.pos.x + p.vel.x * dt, z: p.pos.z + p.vel.z * dt };
    p.ttlMs -= dtMs;
  }
  next.projectiles = next.projectiles.filter((p) => p.ttlMs > 0 && Math.hypot(p.pos.x, p.pos.z) < b.arenaRadius + 3);

  // cull far enemies
  next.enemies = next.enemies.filter((e) => Math.hypot(e.pos.x, e.pos.z) < b.arenaRadius + 5);

  // projectile vs enemy collisions
  if (next.projectiles.length > 0 && next.enemies.length > 0) {
    const deadEnemies = new Set<string>();
    const deadProjectiles = new Set<string>();
    for (const p of next.projectiles) {
      if (deadProjectiles.has(p.id)) continue;
      for (const e of next.enemies) {
        if (deadEnemies.has(e.id)) continue;
        if (dist2(p.pos, e.pos) <= p.r + e.r) {
          e.hp -= Math.max(1, Math.floor(buffs.projectileDamage));
          if (e.hp <= 0) deadEnemies.add(e.id);
          deadProjectiles.add(p.id);
          if (e.hp <= 0 && Math.random() < 0.75) {
            next.coins.push({ id: uid("coin"), pos: { ...e.pos }, r: 0.38, value: 100 });
          }
          break;
        }
      }
    }
    if (deadEnemies.size) next.enemies = next.enemies.filter((e) => !deadEnemies.has(e.id));
    if (deadProjectiles.size) next.projectiles = next.projectiles.filter((p) => !deadProjectiles.has(p.id));
  }

  // collisions
  const canBeHit = next.player.iframesUntilMs <= next.elapsedMs && next.player.dashUntilMs <= next.elapsedMs;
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

  // coins
  const coinsLeft: Coin[] = [];
  for (const coin of next.coins) {
    const got = dist2(coin.pos, next.player.pos) <= coin.r + b.playerRadius;
    if (got) {
      next.score += coin.value;
      events.collected += coin.value;
    } else {
      coinsLeft.push(coin);
    }
  }
  next.coins = coinsLeft;

  // passive score over time (smooth across frame rates)
  next.score += dt * 10;

  // Restore to full health every 2000 score.
  const currentHealTier = Math.floor(next.score / 2000);
  if (currentHealTier >= next.player.nextFullHealTier) {
    next.player.hearts = next.player.maxHearts;
    next.player.nextFullHealTier = currentHealTier + 1;
  }

  if (next.player.hearts <= 0) next.over = true;

  return { state: next, events };
}

