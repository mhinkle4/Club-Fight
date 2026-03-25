type SfxKey = "click" | "collect" | "hit" | "dash" | "gameover";

function makeBeep(freq: number, durationMs: number, type: OscillatorType) {
  const AudioContext_ = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioContext_();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.value = 0.0001;
  o.connect(g);
  g.connect(ctx.destination);
  const t0 = ctx.currentTime;
  const t1 = t0 + durationMs / 1000;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t1);
  o.start(t0);
  o.stop(t1);
  setTimeout(() => void ctx.close(), durationMs + 80);
}

export function playSfx(key: SfxKey, enabled: boolean) {
  if (!enabled) return;
  try {
    switch (key) {
      case "click":
        makeBeep(520, 60, "square");
        break;
      case "collect":
        makeBeep(740, 75, "sine");
        break;
      case "dash":
        makeBeep(330, 70, "sawtooth");
        break;
      case "hit":
        makeBeep(160, 110, "triangle");
        break;
      case "gameover":
        makeBeep(220, 180, "triangle");
        setTimeout(() => makeBeep(165, 220, "triangle"), 90);
        break;
    }
  } catch {
    // If AudioContext is blocked, just stay silent.
  }
}

