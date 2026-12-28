/**
 * Zero-dependency Web Audio micro-mechanical tactile sound synthesizer.
 * Muted by default; AudioContext is lazily created ONLY when enabled or
 * triggered by an explicit user gesture to avoid autoplay console warnings.
 * Compatible with Safari/WebKit (webkitAudioContext) and macOS/iOS resume rules.
 */

let audioCtx: AudioContext | null = null;
let soundEnabled = false;
let unlockListenersInstalled = false;

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export function setSoundEnabledState(enabled: boolean): void {
  soundEnabled = enabled;
}

export function isSoundEnabledState(): boolean {
  return soundEnabled;
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  return (
    window.AudioContext ||
    (window as unknown as WindowWithWebkitAudio).webkitAudioContext ||
    null
  );
}

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) return null;
    try {
      audioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

function handleGestureUnlock(): void {
  if (!soundEnabled && !audioCtx) return;
  const ctx = ensureContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  if (ctx.state === "running") {
    removeAudioUnlockListeners();
  }
}

function removeAudioUnlockListeners(): void {
  if (typeof window === "undefined" || !unlockListenersInstalled) return;
  window.removeEventListener("pointerdown", handleGestureUnlock);
  window.removeEventListener("keydown", handleGestureUnlock);
  unlockListenersInstalled = false;
}

/**
 * Installs passive gesture listeners on window so Safari/iOS unlocks
 * the shared AudioContext on the first interaction when sound is enabled.
 */
export function installAudioUnlockListeners(): () => void {
  if (typeof window === "undefined" || unlockListenersInstalled) {
    return () => {};
  }
  window.addEventListener("pointerdown", handleGestureUnlock, { passive: true });
  window.addEventListener("keydown", handleGestureUnlock, { passive: true });
  unlockListenersInstalled = true;
  return removeAudioUnlockListeners;
}

/**
 * Synchronously resumes a suspended AudioContext inside the active user gesture
 * before scheduling nodes so Safari never drops the first impulse.
 */
function withAudioContext(
  force: boolean,
  schedule: (ctx: AudioContext) => void
): void {
  if (!soundEnabled && !force) return;
  const ctx = ensureContext();
  if (!ctx) return;

  if (ctx.state === "running") {
    schedule(ctx);
    return;
  }

  if (ctx.state === "suspended") {
    try {
      const resumePromise = ctx.resume();
      if (resumePromise && typeof resumePromise.then === "function") {
        resumePromise
          .then(() => {
            if (ctx.state === "running") {
              schedule(ctx);
            }
          })
          .catch(() => {});
      }
    } catch {
      // Ignore audio resume errors silently
    }
  }
}

/**
 * Crisp 17ms mechanical detent click (MacBook trackpad / rotary picker feel).
 */
export function playTick(force = false): void {
  withAudioContext(force, (ctx) => {
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(1780, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.015);

      filter.type = "highpass";
      filter.frequency.setValueAtTime(420, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.0014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.017);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.019);
    } catch {
      // Ignore audio errors silently
    }
  });
}

/**
 * 30ms soft percussive air-snap for 3D flashcard flips.
 */
export function playFlip(): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;
      const duration = 0.03;
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.pow(1 - i / bufferSize, 2.0);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + 0.028);
      filter.Q.setValueAtTime(1.6, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + duration + 0.003);
    } catch {
      // Ignore
    }
  });
}

/**
 * Subtle warm two-tone harmonic chime for correct answers & mastery lock-in.
 */
export function playConfirm(): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;
      const notes = [
        { freq: 587.33, offset: 0, dur: 0.095 }, // D5
        { freq: 880.0, offset: 0.038, dur: 0.125 }, // A5
      ];

      for (const note of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(note.freq, now + note.offset);

        gain.gain.setValueAtTime(0.0001, now + note.offset);
        gain.gain.linearRampToValueAtTime(0.095, now + note.offset + 0.006);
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
  });
}

/**
 * Muted low-frequency damped thud for wrong answers.
 */
export function playSoftError(): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = "sine";
      osc.frequency.setValueAtTime(168, now);
      osc.frequency.exponentialRampToValueAtTime(78, now + 0.052);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(320, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // Ignore
    }
  });
}

export const sound = {
  tick: playTick,
  flip: playFlip,
  confirm: playConfirm,
  softError: playSoftError,
};
