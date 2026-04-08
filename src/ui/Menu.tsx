import { Button, Panel, Subtitle, Title } from "./UiBits";

export function Menu({
  onStart,
}: {
  onStart: () => void;
}) {
  return (
    <div className="overlay">
      <Panel className="menu">
        <Title>CLUB FIGHT</Title>
        <Subtitle>Survive the arena. Shoot fast. Don’t get clipped.</Subtitle>

        <div className="menu-actions">
          <Button onClick={onStart}>Start</Button>
          <Button variant="ghost" onClick={() => window.open("https://www.r3f.dev/", "_blank")}>
            Made with React Three Fiber
          </Button>
        </div>

        <div className="fineprint">
          Controls: <b>WASD</b> move, <b>Arrows</b> aim, <b>Space</b> shoot, <b>Shift</b> dash, <b>Esc</b> pause.
        </div>
      </Panel>
    </div>
  );
}

