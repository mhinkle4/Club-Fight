import type { Difficulty, Settings } from "../game/types";
import { Button, Panel, Subtitle, Title, Toggle } from "./UiBits";

export function Menu({
  settings,
  onChangeSettings,
  onStart,
}: {
  settings: Settings;
  onChangeSettings: (next: Settings) => void;
  onStart: () => void;
}) {
  return (
    <div className="overlay">
      <Panel className="menu">
        <Title>NEON DODGE</Title>
        <Subtitle>Survive the arena. Collect energy. Don’t get clipped.</Subtitle>

        <div className="menu-grid">
          <div className="menu-section">
            <div className="section-title">Difficulty</div>
            <div className="segmented" role="group" aria-label="Difficulty">
              {(["Chill", "Standard", "Nightmare"] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  className={`seg ${settings.difficulty === d ? "on" : ""}`}
                  onClick={() => onChangeSettings({ ...settings, difficulty: d })}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="menu-section">
            <div className="section-title">Options</div>
            <div className="toggles">
              <Toggle
                label="Reduce motion"
                value={settings.reduceMotion}
                onChange={(v) => onChangeSettings({ ...settings, reduceMotion: v })}
              />
              <Toggle label="Sound" value={settings.sound} onChange={(v) => onChangeSettings({ ...settings, sound: v })} />
            </div>
          </div>
        </div>

        <div className="menu-actions">
          <Button onClick={onStart}>Start</Button>
          <Button variant="ghost" onClick={() => window.open("https://www.r3f.dev/", "_blank")}>
            Made with React Three Fiber
          </Button>
        </div>

        <div className="fineprint">
          Controls: <b>WASD</b>/<b>Arrows</b> move, <b>Shift</b> dash, <b>Esc</b> pause.
        </div>
      </Panel>
    </div>
  );
}

