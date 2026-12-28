/**
 * Zero-dependency Web Audio micro-mechanical tactile sound synthesizer.
 * Muted by default; AudioContext is lazily created ONLY on user gesture
 * when enabled to prevent any browser autoplay console warnings.
 */

let audioCtx: AudioContext | null = null;
let soundEnabled = false;

export function setSoundEnabledState(enabled: boolean): void {
  soundEnabled = enabled;
}

export function isSoundEnabledState(): boolean {
  return soundEnabled;
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      audioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * 8ms whisper-quiet high-pass impulse click (trackpad / picker detent).
 */
export function playTick(force = false): void {
  if (!soundEnabled && !force) return;
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.01);

    filter.type = "highpass";
    filter.frequency.setValueAtTime(520, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.038, now + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.014);
  } catch {
    // Ignore audio context errors silently
  }
}

/**
 * 26ms soft percussive air-snap for 3D flashcard flips.
 */
export function playFlip(): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.026);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(1900, now + 0.024);
    filter.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + 0.028);
  } catch {
    // Ignore
  }
}

/**
 * Subtle warm two-tone harmonic chime for correct answers & mastery.
 */
export function playConfirm(): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [
      { freq: 587.33, offset: 0, dur: 0.085 }, // D5
      { freq: 880.0, offset: 0.032, dur: 0.11 }, // A5
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(note.freq, now + note.offset);

      gain.gain.setValueAtTime(0.0001, now + note.offset);
      gain.gain.linearRampToValueAtTime(0.032, now + note.offset + 0.006);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + note.offset + note.dur
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.offset);
      osc.stop(now + note.offset + note.dur + 0.01);
    }
  } catch {
    // Ignore
  }
}

/**
 * Muted low-frequency damped thud for wrong answers.
 */
export function playSoftError(): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "sine";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.038);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(280, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.045);
  } catch {
    // Ignore
  }
}

export const sound = {
  tick: playTick,
  flip: playFlip,
  confirm: playConfirm,
  softError: playSoftError,
};
