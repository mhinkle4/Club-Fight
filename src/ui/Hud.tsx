import type { RunStats } from "../game/types";

function fmtTime(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

export function Hud({ stats, paused }: { stats: RunStats; paused: boolean }) {
  const score = Math.floor(stats.score);
  const dashCharges = Math.max(0, Math.min(3, Math.floor(stats.energy)));
  return (
    <div className="hud" aria-live="polite">
      <div className="timer-center">
        {fmtTime(stats.timeAliveMs)}
      </div>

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
        </div>
      </div>

      <div className="hud-bottom">
        <div className="health-markers" aria-label={`Hearts ${stats.hearts} of ${stats.maxHearts}`}>
          {Array.from({ length: stats.maxHearts }).map((_, i) => (
            <span key={i} className={`heart heart-large ${i < stats.hearts ? "on" : "off"}`} />
          ))}
        </div>
        <div className="bar-wrap">
          <div className="bar-label">
            <span>Dashes</span>
            <span>{dashCharges}/3</span>
          </div>
          <div className="dash-charges" aria-label={`Dash charges ${dashCharges} of 3`}>
            {Array.from({ length: 3 }).map((_, i) => (
              <span key={i} className={`dash-dot ${i < dashCharges ? "on" : "off"}`} />
            ))}
          </div>
        </div>
        <div className="hint">{paused ? "Paused — press Esc to resume" : "WASD move • Arrows aim • Space shoot • Shift dash • Esc pause"}</div>
      </div>
    </div>
  );
}

