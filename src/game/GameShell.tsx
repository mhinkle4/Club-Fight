import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameMode, RunStats, Settings, Vec2 } from "./types";
import { useKeyboard } from "./useKeyboard";
import { GameScene } from "./GameScene";
import { getBalance } from "./balance";
import { makeInitialState, step, type LogicState } from "./GameLogic";
import { clamp } from "./math";
import { Hud } from "../ui/Hud";
import { Menu } from "../ui/Menu";
import { GameOver } from "../ui/GameOver";
import { playSfx } from "./sfx";

const LS_BEST = "neon_dodge_best_v1";
const LS_SETTINGS = "neon_dodge_settings_v1";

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
    const difficulty = v.difficulty === "Chill" || v.difficulty === "Nightmare" ? v.difficulty : "Standard";
    return {
      difficulty,
      reduceMotion: !!v.reduceMotion,
      sound: v.sound !== false,
    };
  } catch {
    return { difficulty: "Standard", reduceMotion: false, sound: true };
  }
}

function saveSettings(s: Settings) {
  localStorage.setItem(LS_SETTINGS, JSON.stringify(s));
}

function moveFromKeys(isDown: (k: string) => boolean): Vec2 {
  const x = (isDown("d") || isDown("D") || isDown("ArrowRight") ? 1 : 0) - (isDown("a") || isDown("A") || isDown("ArrowLeft") ? 1 : 0);
  const z = (isDown("s") || isDown("S") || isDown("ArrowDown") ? 1 : 0) - (isDown("w") || isDown("W") || isDown("ArrowUp") ? 1 : 0);
  return { x, z };
}

export function GameShell() {
  const kb = useKeyboard();
  const [mode, setMode] = useState<GameMode>("menu");
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [bestScore, setBestScore] = useState(() => loadBestScore());

  const balance = useMemo(() => getBalance(settings.difficulty), [settings.difficulty]);

  const logicRef = useRef<LogicState | null>(null);
  const lastFrameMs = useRef<number | null>(null);
  const pausedRef = useRef(false);

  const [scene, setScene] = useState(() => {
    const init = makeInitialState(balance);
    return {
      playerPos: init.player.pos,
      playerIFrames: false,
      enemies: init.enemies,
      collectibles: init.collectibles,
      stats: {
        score: 0,
        bestScore,
        timeAliveMs: 0,
        energy: init.player.energy,
        hearts: init.player.hearts,
      } satisfies RunStats,
    };
  });

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const hardReset = useCallback(() => {
    const init = makeInitialState(balance);
    logicRef.current = init;
    lastFrameMs.current = null;
    pausedRef.current = false;
    setScene((prev) => ({
      ...prev,
      playerPos: init.player.pos,
      playerIFrames: false,
      enemies: init.enemies,
      collectibles: init.collectibles,
      stats: {
        score: 0,
        bestScore,
        timeAliveMs: 0,
        energy: init.player.energy,
        hearts: init.player.hearts,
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
    if (!logicRef.current) logicRef.current = makeInitialState(balance);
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
          onGameOver={() => {
            setMode("gameover");
            pausedRef.current = false;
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

      {(mode === "playing" || mode === "paused") && <Hud stats={scene.stats} difficulty={settings.difficulty} paused={mode === "paused"} />}
      {mode === "menu" && (
        <Menu
          settings={settings}
          onChangeSettings={(next) => {
            playSfx("click", next.sound);
            setSettings(next);
          }}
          onStart={start}
        />
      )}
      {mode === "paused" && (
        <div className="overlay">
          <div className="pause-chip">Paused</div>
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
  onGameOver,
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
  onGameOver: () => void;
  scene: {
    playerPos: Vec2;
    playerIFrames: boolean;
    enemies: LogicState["enemies"];
    collectibles: LogicState["collectibles"];
    stats: RunStats;
  };
  setScene: React.Dispatch<
    React.SetStateAction<{
      playerPos: Vec2;
      playerIFrames: boolean;
      enemies: LogicState["enemies"];
      collectibles: LogicState["collectibles"];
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

    const logic = logicRef.current ?? makeInitialState(balance);
    const move = moveFromKeys(kb.isDown);
    const dash = kb.isDown("Shift") || kb.isDown("ShiftLeft") || kb.isDown("ShiftRight");

    const { state: next, events } = step(logic, { move, dash }, dtMs, balance);
    logicRef.current = next;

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
        collectibles: next.collectibles,
        stats: {
          ...prevScene.stats,
          score: next.score,
          bestScore: Math.max(bestScore, finalScore),
          timeAliveMs: next.elapsedMs,
          energy: next.player.energy,
          hearts: next.player.hearts,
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
      collectibles: next.collectibles,
      stats: {
        ...prevScene.stats,
        score: next.score,
        bestScore,
        timeAliveMs: next.elapsedMs,
        energy: next.player.energy,
        hearts: next.player.hearts,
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
      enemyRadius={balance.enemyRadius}
      collectibles={scene.collectibles}
      onArenaClick={onArenaClick}
    />
  );
}

