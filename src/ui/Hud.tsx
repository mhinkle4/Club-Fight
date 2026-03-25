import type { Difficulty, RunStats } from "../game/types";

function fmtTime(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

export function Hud({ stats, difficulty, paused }: { stats: RunStats; difficulty: Difficulty; paused: boolean }) {
  const score = Math.floor(stats.score);
  const energyPct = Math.max(0, Math.min(100, stats.energy));
  return (
    <div className="hud" aria-live="polite">
      <div className="hud-top">
        <div className="hud-left">
          <div className="pill">
            <span className="pill-label">Score</span>
            <span className="pill-value">{score.toLocaleString()}</span>
          </div>
          <div className="pill muted">
            <span className="pill-label">Best</span>
            <span className="pill-value">{Math.floor(stats.bestScore).toLocaleString()}</span>
          </div>
          <div className="pill muted">
            <span className="pill-label">Mode</span>
            <span className="pill-value">{difficulty}</span>
          </div>
        </div>

        <div className="hud-right">
          <div className="pill">
            <span className="pill-label">Time</span>
            <span className="pill-value">{fmtTime(stats.timeAliveMs)}</span>
          </div>
          <div className="hearts" aria-label={`Hearts ${stats.hearts}`}>
            {Array.from({ length: 3 }).map((_, i) => (
              <span key={i} className={`heart ${i < stats.hearts ? "on" : ""}`} />
            ))}
          </div>
        </div>
      </div>

      <div className="hud-bottom">
        <div className="energy" aria-label={`Energy ${Math.round(energyPct)} percent`}>
          <div className="energy-bar" style={{ width: `${energyPct}%` }} />
        </div>
        <div className="hint">{paused ? "Paused — press Esc to resume" : "WASD/Arrows to move • Shift to dash • Esc to pause"}</div>
      </div>
    </div>
  );
}

