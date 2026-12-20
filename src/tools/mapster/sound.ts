/**
 * Gentle, optional Web Audio cues for Mapster.
 * Only plays when soundEnabled is true and the browser supports Web Audio.
 */
function playTone(
  freq: number,
  duration: number,
  delay = 0,
  type: OscillatorType = "sine",
  gainValue = 0.08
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
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(
      gainValue,
      ctx.currentTime + delay + 0.02
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + delay + duration
    );
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.02);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, (delay + duration + 0.15) * 1000);
  } catch {
    // Audio playback is strictly optional.
  }
}

export function playCorrectSound(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.14, 0); // C5
  playTone(659.25, 0.2, 0.09); // E5
}

export function playWrongSound(enabled: boolean) {
  if (!enabled) return;
  playTone(260, 0.16, 0, "triangle", 0.06);
}

export function playStreakSound(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.12, 0); // C5
  playTone(659.25, 0.12, 0.08); // E5
  playTone(783.99, 0.22, 0.16); // G5
}

export function playPerfectSound(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.15, 0); // C5
  playTone(659.25, 0.15, 0.1); // E5
  playTone(783.99, 0.15, 0.2); // G5
  playTone(1046.5, 0.36, 0.32); // C6
}
