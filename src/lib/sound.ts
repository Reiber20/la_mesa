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
 * Sintetiza un "toc" seco y orgánico de ficha de madera sobre mesa (sin archivos externos).
 * Más agudo al sumar (pitchBoost > 1) y más grave al restar (pitchBoost < 1).
 */
export function playWoodTap(enabled = true, pitchBoost = 1): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Resonancia cálida de cuerpo de madera
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'triangle';
  bodyOsc.frequency.setValueAtTime(310 * pitchBoost, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(125 * pitchBoost, now + 0.042);

  bodyGain.gain.setValueAtTime(0.18, now);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

  bodyOsc.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  bodyOsc.start(now);
  bodyOsc.stop(now + 0.052);

  // Armónico corto para sensación seca de golpe en roble
  const knockOsc = ctx.createOscillator();
  const knockGain = ctx.createGain();
  knockOsc.type = 'sine';
  knockOsc.frequency.setValueAtTime(620 * pitchBoost, now);
  knockOsc.frequency.exponentialRampToValueAtTime(240 * pitchBoost, now + 0.018);

  knockGain.gain.setValueAtTime(0.09, now);
  knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

  knockOsc.connect(knockGain);
  knockGain.connect(ctx.destination);
  knockOsc.start(now);
  knockOsc.stop(now + 0.024);
}

/**
 * Breve traqueteo de dados de madera rodando sobre el tablero.
 */
export function playDiceClatter(enabled = true): void {
  if (!enabled) return;
  const offsets = [0, 38, 84, 134];
  const pitches = [1.08, 1.26, 0.92, 1.14];
  offsets.forEach((delayMs, idx) => {
    window.setTimeout(() => {
      playWoodTap(true, pitches[idx]);
    }, delayMs);
  });
}

export function playSoftClick(enabled = true): void {
  playWoodTap(enabled, 1.05);
}

export function playTimerFinishedSound(enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99];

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
