import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameMode, RunStats, Settings, Vec2 } from "./types";
import { useKeyboard } from "./useKeyboard";
import { GameScene } from "./GameScene";
import { getBalance } from "./balance";
import { makeInitialState, step, type LogicState, type RuntimeBuffs } from "./GameLogic";
import { clamp } from "./math";
import { Hud } from "../ui/Hud";
import { Menu } from "../ui/Menu";
import { GameOver } from "../ui/GameOver";
import { playSfx } from "./sfx";
import { Button, Panel, Subtitle, Title } from "../ui/UiBits";

const LS_BEST = "neon_dodge_best_v1";
const LS_SETTINGS = "neon_dodge_settings_v1";

type UpgradeId =
  | "moveSpeed"
  | "fireRate"
  | "dashRegen"
  | "homing"
  | "spread"
  | "doubleShot"
  | "damage"
  | "maxHealth";

type UpgradeChoice = {
  id: UpgradeId;
  label: string;
  description: string;
};

function loadBestScore() {
  const raw = localStorage.getItem(LS_BEST);
  const v = raw ? Number(raw) : 0;
  return Number.isFinite(v) ? v : 0;
}

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS);
    if (!raw) throw new Error("no settings");
    const v = JSON.parse(raw) as Partial<Settings>;
    return {
      reduceMotion: !!v.reduceMotion,
      sound: v.sound !== false,
    };
  } catch {
    return { reduceMotion: false, sound: true };
  }
}

function moveFromKeys(isDown: (k: string) => boolean): Vec2 {
  const x = (isDown("d") || isDown("D") ? 1 : 0) - (isDown("a") || isDown("A") ? 1 : 0);
  const z = (isDown("s") || isDown("S") ? 1 : 0) - (isDown("w") || isDown("W") ? 1 : 0);
  return { x, z };
}

function aimFromKeys(isDown: (k: string) => boolean): Vec2 {
  const x = (isDown("ArrowRight") ? 1 : 0) - (isDown("ArrowLeft") ? 1 : 0);
  const z = (isDown("ArrowDown") ? 1 : 0) - (isDown("ArrowUp") ? 1 : 0);
  return { x, z };
}

function pickUpgradeChoices(buffs: RuntimeBuffs): UpgradeChoice[] {
  const pool: UpgradeChoice[] = [
    { id: "moveSpeed", label: "Swift Boots", description: "+15% move speed" },
    { id: "fireRate", label: "Rapid Fire", description: "+20% fire rate" },
    { id: "dashRegen", label: "Dash Core", description: "+25% dash regen" },
    { id: "damage", label: "Power Rounds", description: "+1 bullet damage" },
    { id: "maxHealth", label: "Vital Core", description: "+1 max health and heal 1" },
  ];
  if (!buffs.homingShots) pool.push({ id: "homing", label: "Homing Bullets", description: "Shots curve toward enemies" });
  if (!buffs.spreadShot) pool.push({ id: "spread", label: "Spread Shot", description: "Fire extra angled bullets" });
  if (!buffs.doubleShot) pool.push({ id: "doubleShot", label: "Double Shot", description: "Fire two bullets at once" });

  const picked: UpgradeChoice[] = [];
  const copy = pool.slice();
  while (picked.length < 3 && copy.length > 0) {
    const idx = (Math.random() * copy.length) | 0;
    picked.push(copy.splice(idx, 1)[0]);
  }
  return picked;
}

export function GameShell() {
  const kb = useKeyboard();
  const [mode, setMode] = useState<GameMode>("menu");
  const [settings] = useState<Settings>(() => loadSettings());
  const [bestScore, setBestScore] = useState(() => loadBestScore());
  const [buffs, setBuffs] = useState<RuntimeBuffs>({
    moveSpeedMul: 1,
    fireRateMul: 1,
    dashRegenMul: 1,
    projectileDamage: 1,
    homingShots: false,
    spreadShot: false,
    doubleShot: false,
  });
  const [milestoneClaimed, setMilestoneClaimed] = useState(0);
  const [pendingMilestone, setPendingMilestone] = useState<number | null>(null);
  const [levelUpChoices, setLevelUpChoices] = useState<UpgradeChoice[]>([]);

  const balance = useMemo(() => getBalance("Chill"), []);

  const logicRef = useRef<LogicState | null>(null);
  const lastFrameMs = useRef<number | null>(null);
  const pausedRef = useRef(false);

  const [scene, setScene] = useState(() => {
    const init = makeInitialState();
    return {
      playerPos: init.player.pos,
      playerIFrames: false,
      enemies: init.enemies,
      projectiles: init.projectiles,
      coins: init.coins,
      stats: {
        score: 0,
        bestScore,
        timeAliveMs: 0,
        energy: init.player.dashCharges,
        hearts: init.player.hearts,
        maxHearts: init.player.maxHearts,
      } satisfies RunStats,
    };
  });

  const hardReset = useCallback(() => {
    const init = makeInitialState();
    logicRef.current = init;
    lastFrameMs.current = null;
    pausedRef.current = false;
    setBuffs({
      moveSpeedMul: 1,
      fireRateMul: 1,
      dashRegenMul: 1,
      projectileDamage: 1,
      homingShots: false,
      spreadShot: false,
      doubleShot: false,
    });
    setMilestoneClaimed(0);
    setPendingMilestone(null);
    setLevelUpChoices([]);
    setScene((prev) => ({
      ...prev,
      playerPos: init.player.pos,
      playerIFrames: false,
      enemies: init.enemies,
      projectiles: init.projectiles,
      coins: init.coins,
      stats: {
        score: 0,
        bestScore,
        timeAliveMs: 0,
        energy: init.player.dashCharges,
        hearts: init.player.hearts,
        maxHearts: init.player.maxHearts,
      },
    }));
  }, [balance, bestScore]);

  const start = useCallback(() => {
    playSfx("click", settings.sound);
    hardReset();
    setMode("playing");
  }, [hardReset, settings.sound]);

  const restart = useCallback(() => {
    playSfx("click", settings.sound);
    hardReset();
    setMode("playing");
  }, [hardReset, settings.sound]);

  const toMenu = useCallback(() => {
    playSfx("click", settings.sound);
    setMode("menu");
  }, [settings.sound]);

  // Toggle pause from anywhere in-game
  useEffect(() => {
    const onKey = () => {
      if (kb.consumePressed("Escape")) {
        if (mode === "playing") {
          setMode("paused");
          pausedRef.current = true;
        } else if (mode === "paused") {
          setMode("playing");
          pausedRef.current = false;
          lastFrameMs.current = null;
        }
      }
    };
    const t = window.setInterval(onKey, 16);
    return () => window.clearInterval(t);
  }, [kb, mode]);

  // ensure logic exists
  useEffect(() => {
    if (!logicRef.current) logicRef.current = makeInitialState();
    // if difficulty changes in menu, refresh preview
    if (mode === "menu") hardReset();
  }, [balance, hardReset, mode]);


  const onArenaClick = useCallback(() => {
    // Helpful to focus canvas on click for keyboard controls.
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  return (
    <div className="game-root">
      <Canvas
        className="canvas"
        camera={{ position: [0, 10.5, 8], fov: 55, near: 0.1, far: 100 }}
        dpr={[1, 2]}
      >
        <GameRunner
          mode={mode}
          kb={kb}
          settings={settings}
          balance={balance}
          bestScore={bestScore}
          setBestScore={setBestScore}
          buffs={buffs}
          milestoneClaimed={milestoneClaimed}
          setMilestoneClaimed={setMilestoneClaimed}
          setPendingMilestone={setPendingMilestone}
          onGameOver={() => {
            setMode("gameover");
            pausedRef.current = false;
            lastFrameMs.current = null;
          }}
          onLevelUp={() => {
            if (logicRef.current) {
              // Prevent momentum/dash carry-over when level-up interrupts gameplay.
              logicRef.current.player.vel = { x: 0, z: 0 };
              logicRef.current.player.dashUntilMs = logicRef.current.elapsedMs;
              logicRef.current.player.burstShotsLeft = 0;
            }
            setLevelUpChoices(pickUpgradeChoices(buffs));
            setMode("levelup");
            pausedRef.current = true;
            lastFrameMs.current = null;
          }}
          scene={scene}
          setScene={setScene}
          logicRef={logicRef}
          lastFrameMs={lastFrameMs}
          pausedRef={pausedRef}
          onArenaClick={onArenaClick}
        />
      </Canvas>

      {(mode === "playing" || mode === "paused") && <Hud stats={scene.stats} paused={mode === "paused"} />}
      {mode === "menu" && (
        <Menu onStart={start} />
      )}
      {mode === "paused" && (
        <div className="overlay">
          <div className="pause-chip">Paused</div>
        </div>
      )}
      {mode === "levelup" && (
        <div className="overlay">
          <Panel className="menu">
            <Title>Choose a Buff</Title>
            <Subtitle>Milestone {pendingMilestone ? pendingMilestone * 1000 : 0} reached.</Subtitle>
            <div className="menu-actions">
              {levelUpChoices.map((choice) => (
                <Button
                  key={choice.id}
                  onClick={() => {
                    setBuffs((b) => {
                      if (!logicRef.current) return b;
                      const logic = logicRef.current;
                      switch (choice.id) {
                        case "moveSpeed":
                          return { ...b, moveSpeedMul: b.moveSpeedMul + 0.15 };
                        case "fireRate":
                          return { ...b, fireRateMul: b.fireRateMul + 0.2 };
                        case "dashRegen":
                          return { ...b, dashRegenMul: b.dashRegenMul + 0.25 };
                        case "homing":
                          return { ...b, homingShots: true };
                        case "spread":
                          return { ...b, spreadShot: true };
                        case "doubleShot":
                          return { ...b, doubleShot: true };
                        case "damage":
                          return { ...b, projectileDamage: b.projectileDamage + 1 };
                        case "maxHealth":
                          logic.player.maxHearts += 1;
                          logic.player.hearts = Math.min(logic.player.maxHearts, logic.player.hearts + 1);
                          return b;
                        default:
                          return b;
                      }
                    });
                    if (pendingMilestone != null) setMilestoneClaimed(pendingMilestone);
                    setPendingMilestone(null);
                    setLevelUpChoices([]);
                    setMode("playing");
                    pausedRef.current = false;
                    lastFrameMs.current = null;
                  }}
                >
                  {choice.label} ({choice.description})
                </Button>
              ))}
            </div>
          </Panel>
        </div>
      )}
      {mode === "gameover" && <GameOver stats={scene.stats} onRestart={restart} onToMenu={toMenu} />}
    </div>
  );
}

function GameRunner({
  mode,
  kb,
  settings,
  balance,
  bestScore,
  setBestScore,
  buffs,
  milestoneClaimed,
  setMilestoneClaimed,
  setPendingMilestone,
  onGameOver,
  onLevelUp,
  scene,
  setScene,
  logicRef,
  lastFrameMs,
  pausedRef,
  onArenaClick,
}: {
  mode: GameMode;
  kb: ReturnType<typeof useKeyboard>;
  settings: Settings;
  balance: ReturnType<typeof getBalance>;
  bestScore: number;
  setBestScore: (n: number) => void;
  buffs: RuntimeBuffs;
  milestoneClaimed: number;
  setMilestoneClaimed: React.Dispatch<React.SetStateAction<number>>;
  setPendingMilestone: React.Dispatch<React.SetStateAction<number | null>>;
  onGameOver: () => void;
  onLevelUp: () => void;
  scene: {
    playerPos: Vec2;
    playerIFrames: boolean;
    enemies: LogicState["enemies"];
    projectiles: LogicState["projectiles"];
    coins: LogicState["coins"];
    stats: RunStats;
  };
  setScene: React.Dispatch<
    React.SetStateAction<{
      playerPos: Vec2;
      playerIFrames: boolean;
      enemies: LogicState["enemies"];
      projectiles: LogicState["projectiles"];
      coins: LogicState["coins"];
      stats: RunStats;
    }>
  >;
  logicRef: React.MutableRefObject<LogicState | null>;
  lastFrameMs: React.MutableRefObject<number | null>;
  pausedRef: React.MutableRefObject<boolean>;
  onArenaClick: () => void;
}) {
  // drive the world via render loop
  // (we avoid allocations by keeping logic in a ref and only committing snapshots for rendering)
  useFrame(() => {
    if (mode !== "playing") return;
    if (pausedRef.current) return;

    const now = performance.now();
    const prev = lastFrameMs.current;
    lastFrameMs.current = now;
    const dtMs = clamp(prev == null ? 16 : now - prev, 0, 40);

    const logic = logicRef.current ?? makeInitialState();
    const move = moveFromKeys(kb.isDown);
    const aim = aimFromKeys(kb.isDown);
    const dash = kb.consumeAnyPressed(["Shift", "ShiftLeft", "ShiftRight"]);
    const shoot = kb.consumeAnyPressed([" ", "Space", "Spacebar"]);

    const { state: next, events } = step(logic, { move, aim, dash, shoot }, dtMs, balance, buffs);
    logicRef.current = next;
    const reachedMilestone = Math.floor(next.score / 1000);
    if (reachedMilestone > milestoneClaimed) {
      setPendingMilestone(reachedMilestone);
      setMilestoneClaimed(reachedMilestone);
      queueMicrotask(() => {
        onLevelUp();
      });
      return;
    }


    if (events.dashed) playSfx("dash", settings.sound);
    if (events.collected) playSfx("collect", settings.sound);
    if (events.hit) playSfx("hit", settings.sound);

    if (next.over) {
      playSfx("gameover", settings.sound);
      const finalScore = next.score;
      if (finalScore > bestScore) {
        setBestScore(finalScore);
        localStorage.setItem(LS_BEST, String(finalScore));
      }
      // commit one last snapshot
      setScene((prevScene) => ({
        ...prevScene,
        playerPos: next.player.pos,
        playerIFrames: next.player.iframesUntilMs > next.elapsedMs,
        enemies: next.enemies,
        projectiles: next.projectiles,
        coins: next.coins,
        stats: {
          ...prevScene.stats,
          score: next.score,
          bestScore: Math.max(bestScore, finalScore),
          timeAliveMs: next.elapsedMs,
          energy: next.player.dashCharges,
          hearts: next.player.hearts,
          maxHearts: next.player.maxHearts,
        },
      }));
      // flip mode by mutating window state (handled by parent via setMode not accessible here)
      // We use a microtask to avoid state update during render loop in React.
      queueMicrotask(() => {
        onGameOver();
      });
      return;
    }

    // snapshot for render + HUD
    setScene((prevScene) => ({
      ...prevScene,
      playerPos: next.player.pos,
      playerIFrames: next.player.iframesUntilMs > next.elapsedMs,
      enemies: next.enemies,
      projectiles: next.projectiles,
      coins: next.coins,
      stats: {
        ...prevScene.stats,
        score: next.score,
        bestScore,
        timeAliveMs: next.elapsedMs,
        energy: next.player.dashCharges,
        hearts: next.player.hearts,
        maxHearts: next.player.maxHearts,
      },
    }));
  });

  return (
    <GameScene
      reduceMotion={settings.reduceMotion}
      arenaRadius={balance.arenaRadius}
      playerPos={scene.playerPos}
      playerRadius={balance.playerRadius}
      playerIFrames={scene.playerIFrames}
      enemies={scene.enemies}
      projectiles={scene.projectiles}
      coins={scene.coins}
      onArenaClick={onArenaClick}
    />
  );
}

