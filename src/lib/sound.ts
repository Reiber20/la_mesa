let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Sintetiza un "toc" seco de ficha de madera sobre tablero sin archivos externos.
 */
export function playWoodTap(enabled = true, pitchBoost = 1): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Cuerpo resonante corto de madera
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(290 * pitchBoost, now);
  osc.frequency.exponentialRampToValueAtTime(115 * pitchBoost, now + 0.045);

  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);
}

/**
 * Breve chasquido múltiple simulando dados de madera/hueso rodando sobre la mesa.
 */
export function playDiceClatter(enabled = true): void {
  if (!enabled) return;
  const offsets = [0, 42, 88, 138];
  const pitches = [1.05, 1.25, 0.92, 1.15];
  offsets.forEach((delayMs, idx) => {
    window.setTimeout(() => {
      playWoodTap(true, pitches[idx]);
    }, delayMs);
  });
}

export function playSoftClick(enabled = true): void {
  playWoodTap(enabled, 1.1);
}

export function playTimerFinishedSound(enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.14);

    gain.gain.setValueAtTime(0.001, now + idx * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.14 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.14);
    osc.stop(now + idx * 0.14 + 0.3);
  });
}
