/**
 * Calm, nature-inspired Web Audio cues tailored to Safe Space.
 * Uses soft sine / triangle harmonics reminiscent of wooden chimes and bells.
 * Strictly optional and plays only when soundEnabled is true.
 */
function playChime(
  freq: number,
  duration: number,
  delay = 0,
  type: OscillatorType = "sine",
  gainValue = 0.065
) {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, ctx.currentTime + delay);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(gainValue, ctx.currentTime + delay + 0.018);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + delay + duration
    );

    overGain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
    overGain.gain.linearRampToValueAtTime(
      gainValue * 0.18,
      ctx.currentTime + delay + 0.012
    );
    overGain.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + delay + duration * 0.65
    );

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime + delay);
    overtone.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.04);
    overtone.stop(ctx.currentTime + delay + duration + 0.04);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, (delay + duration + 0.15) * 1000);
  } catch {
    // Audio playback is strictly optional.
  }
}

/** Soft wooden click when a new flag tile flips open or a button confirms */
export function playTileRevealSound(enabled: boolean) {
  if (!enabled) return;
  playChime(392.0, 0.12, 0, "triangle", 0.045); // G4
  playChime(493.88, 0.14, 0.04, "sine", 0.03); // B4
}

/** Gentle marimba-like correct chime */
export function playCorrectSound(enabled: boolean) {
  if (!enabled) return;
  playChime(523.25, 0.22, 0, "sine", 0.06); // C5
  playChime(659.25, 0.3, 0.09, "sine", 0.055); // E5
}

/** Soft low muted tone for an incorrect guess */
export function playWrongSound(enabled: boolean) {
  if (!enabled) return;
  playChime(246.94, 0.18, 0, "triangle", 0.05); // B3
  playChime(196.0, 0.22, 0.08, "triangle", 0.04); // G3
}

/** Rising pentatonic wind-chime for 3-7 streaks; grand arpeggio at 8+ */
export function playStreakSound(enabled: boolean, streakCount = 3) {
  if (!enabled) return;
  if (streakCount >= 8) {
    playGrandStreakSound(enabled);
    return;
  }
  const baseNotes = [523.25, 587.33, 659.25, 783.99, 880.0]; // C5 D5 E5 G5 A5
  const count = Math.min(5, Math.max(3, streakCount - 1));
  for (let i = 0; i < count; i++) {
    playChime(baseNotes[i], 0.28, i * 0.075, "sine", 0.06);
  }
}

/** Grand luminous chord arpeggio for 10+ streak */
export function playGrandStreakSound(enabled: boolean) {
  if (!enabled) return;
  const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
  chord.forEach((note, i) => {
    playChime(note, 0.55, i * 0.07, "sine", 0.065);
  });
}

/** Warm celebratory cadence for a 100/100 perfect round */
export function playPerfectSound(enabled: boolean) {
  if (!enabled) return;
  playChime(392.0, 0.35, 0, "sine", 0.055); // G4
  playChime(523.25, 0.35, 0.09, "sine", 0.06); // C5
  playChime(659.25, 0.4, 0.18, "sine", 0.06); // E5
  playChime(783.99, 0.45, 0.27, "sine", 0.065); // G5
  playChime(1046.5, 0.72, 0.38, "sine", 0.075); // C6
}
