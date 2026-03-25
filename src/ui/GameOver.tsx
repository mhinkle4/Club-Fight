import type { RunStats } from "../game/types";
import { Button, Panel, Subtitle, Title } from "./UiBits";

export function GameOver({
  stats,
  onRestart,
  onToMenu,
}: {
  stats: RunStats;
  onRestart: () => void;
  onToMenu: () => void;
}) {
  return (
    <div className="overlay">
      <Panel className="menu">
        <Title>GAME OVER</Title>
        <Subtitle>You lasted {Math.floor(stats.timeAliveMs / 1000)}s and scored {Math.floor(stats.score).toLocaleString()}.</Subtitle>

        <div className="menu-actions">
          <Button onClick={onRestart}>Run it back</Button>
          <Button variant="ghost" onClick={onToMenu}>
            Back to menu
          </Button>
        </div>
      </Panel>
    </div>
  );
}

