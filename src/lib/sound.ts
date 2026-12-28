/**
 * Raim Multi-Voice Physical-Modeling Web Audio Acoustic Engine.
 * Zero external audio assets; combines filtered-noise transients, warm resonant
 * bodies, and ±3% organic micro-pitch variation so every UI surface feels tactile,
 * distinct, and calm — never loud or gamey.
 *
 * Safari / WebKit compatible: lazily creates AudioContext ONLY inside a user
 * gesture (zero autoplay warnings), synchronously calls ctx.resume(), and
 * schedules safely once running.
 */

let audioCtx: AudioContext | null = null;
let soundEnabled = true;
let unlockListenersInstalled = false;
let cachedPinkNoise: AudioBuffer | null = null;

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

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedPinkNoise && cachedPinkNoise.sampleRate === ctx.sampleRate) {
    return cachedPinkNoise;
  }
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }
  cachedPinkNoise = buffer;
  return buffer;
}

/** ±3% organic micro-pitch variation so repeated taps feel machined, never robotic. */
function jitter(base: number): number {
  return base * (0.97 + Math.random() * 0.06);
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
 * Installs passive gesture listeners so Safari/iOS unlocks AudioContext
 * cleanly on the user's first pointer/key interaction with zero autoplay warnings.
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
      // Ignore silently
    }
  }
}

/**
 * 1. Apple Watch Digital Crown rotary tick (14ms):
 *    Segmented tabs, L1–L4 / Sem pills, Spotlight arrow navigation.
 */
export function playDetent(force = false): void {
  withAudioContext(force, (ctx) => {
    try {
      const now = ctx.currentTime;

      // Crisp bandpass transient
      const noise = ctx.createBufferSource();
      noise.buffer = getPinkNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(jitter(3200), now);
      bp.Q.setValueAtTime(3.0, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.009);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now, Math.random() * 0.1, 0.012);

      // Tight high resonant crown body
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(jitter(1920), now);
      osc.frequency.exponentialRampToValueAtTime(jitter(780), now + 0.013);
      oGain.gain.setValueAtTime(0.0001, now);
      oGain.gain.linearRampToValueAtTime(0.085, now + 0.0012);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.016);
    } catch {
      // Ignore
    }
  });
}

/**
 * 2. Weighted MacBook Force Touch press (28ms):
 *    Primary CTAs, course cards, Save as PDF, Save Result Card.
 */
export function playThock(): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;

      // Weighted low-mid body
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(jitter(182), now);
      osc.frequency.exponentialRampToValueAtTime(jitter(84), now + 0.026);
      lpf.type = "lowpass";
      lpf.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.135, now + 0.0025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.032);

      // Subtle damped tactile surface tap
      const noise = ctx.createBufferSource();
      noise.buffer = getPinkNoiseBuffer(ctx);
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = "bandpass";
      nFilter.frequency.setValueAtTime(jitter(920), now);
      nFilter.Q.setValueAtTime(1.4, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.065, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now, Math.random() * 0.1, 0.015);
    } catch {
      // Ignore
    }
  });
}

/**
 * 3. Directional crystal inflection (46ms):
 *    Rising 440Hz -> 640Hz (ON); falling 540Hz -> 360Hz (OFF).
 *    Theme, Language, Focus Mode, Sound toggle, switches, bookmarks, flags.
 */
export function playToggle(isOn: boolean, force = false): void {
  withAudioContext(force, (ctx) => {
    try {
      const now = ctx.currentTime;
      const startFreq = jitter(isOn ? 440 : 540);
      const endFreq = jitter(isOn ? 640 : 360);

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.042);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(startFreq * 2, now);
      overtone.frequency.exponentialRampToValueAtTime(endFreq * 2, now + 0.042);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

      overGain.gain.setValueAtTime(0.0001, now);
      overGain.gain.linearRampToValueAtTime(0.022, now + 0.003);
      overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(ctx.destination);
      overGain.connect(ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.052);
      overtone.stop(now + 0.04);
    } catch {
      // Ignore
    }
  });
}

/**
 * 4. Silky low-pass glass/air swell (85ms):
 *    Opening or closing Spotlight (⌘K) and modals.
 */
export function playBloom(opening: boolean): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;
      const dur = 0.085;

      // Airy filtered sweep
      const noise = ctx.createBufferSource();
      noise.buffer = getPinkNoiseBuffer(ctx);
      const lpf = ctx.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.Q.setValueAtTime(2.2, now);
      lpf.frequency.setValueAtTime(opening ? 320 : 1380, now);
      lpf.frequency.exponentialRampToValueAtTime(
        opening ? 1480 : 280,
        now + dur
      );
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.075, now + 0.024);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      noise.connect(lpf);
      lpf.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now, Math.random() * 0.08, dur + 0.01);

      // Subtle glass harmonic undertone
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(jitter(opening ? 493.88 : 440), now);
      osc.frequency.exponentialRampToValueAtTime(
        jitter(opening ? 587.33 : 349.23),
        now + dur
      );
      oGain.gain.setValueAtTime(0.0001, now);
      oGain.gain.linearRampToValueAtTime(0.042, now + 0.018);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch {
      // Ignore
    }
  });
}

/**
 * 5. Tactile cardstock flick (55ms):
 *    3D Flashcard flips.
 */
export function playCardFlip(): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;
      const dur = 0.055;

      // Textured pink-noise brush
      const noise = ctx.createBufferSource();
      noise.buffer = getPinkNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(jitter(900), now);
      bp.frequency.exponentialRampToValueAtTime(jitter(2300), now + dur);
      bp.Q.setValueAtTime(1.5, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.115, now + 0.01);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now, Math.random() * 0.1, dur + 0.01);

      // Subtle hollow paper body thump
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(jitter(240), now);
      osc.frequency.exponentialRampToValueAtTime(jitter(128), now + 0.032);
      oGain.gain.setValueAtTime(0.0001, now);
      oGain.gain.linearRampToValueAtTime(0.06, now + 0.004);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {
      // Ignore
    }
  });
}

const PENTATONIC_ROOTS = [
  523.25, // C5 (streak 1)
  587.33, // D5 (streak 2)
  659.25, // E5 (streak 3)
  783.99, // G5 (streak 4)
  880.0, // A5 (streak 5)
  1046.5, // C6 (streak 6+)
];

/**
 * 6. Warm Rhodes/marimba harmonic dyad climbing a pentatonic scale by streak (1..6+).
 */
export function playCorrect(streak = 1): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;
      const idx = Math.min(PENTATONIC_ROOTS.length - 1, Math.max(0, streak - 1));
      const root = jitter(PENTATONIC_ROOTS[idx]);
      const dyad = [
        { freq: root, offset: 0, dur: 0.125, peak: 0.09 },
        { freq: root * 1.498, offset: 0.036, dur: 0.15, peak: 0.075 },
      ];

      for (const note of dyad) {
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const g1 = ctx.createGain();
        const g2 = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(note.freq, now + note.offset);

        // Soft Rhodes 2nd harmonic warmth
        over.type = "triangle";
        over.frequency.setValueAtTime(note.freq * 2, now + note.offset);

        g1.gain.setValueAtTime(0.0001, now + note.offset);
        g1.gain.linearRampToValueAtTime(note.peak, now + note.offset + 0.006);
        g1.gain.exponentialRampToValueAtTime(
          0.0001,
          now + note.offset + note.dur
        );

        g2.gain.setValueAtTime(0.0001, now + note.offset);
        g2.gain.linearRampToValueAtTime(
          note.peak * 0.22,
          now + note.offset + 0.004
        );
        g2.gain.exponentialRampToValueAtTime(
          0.0001,
          now + note.offset + note.dur * 0.55
        );

        osc.connect(g1);
        over.connect(g2);
        g1.connect(ctx.destination);
        g2.connect(ctx.destination);

        osc.start(now + note.offset);
        over.start(now + note.offset);
        osc.stop(now + note.offset + note.dur + 0.01);
        over.stop(now + note.offset + note.dur + 0.01);
      }
    } catch {
      // Ignore
    }
  });
}

/**
 * 7. Gentle, non-harsh muted wooden double-thud for wrong answers.
 */
export function playWrong(): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;
      const knocks = [
        { startFreq: 185, endFreq: 102, offset: 0, peak: 0.11 },
        { startFreq: 148, endFreq: 82, offset: 0.062, peak: 0.095 },
      ];

      for (const knock of knocks) {
        const osc = ctx.createOscillator();
        const lpf = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(jitter(knock.startFreq), now + knock.offset);
        osc.frequency.exponentialRampToValueAtTime(
          jitter(knock.endFreq),
          now + knock.offset + 0.044
        );

        lpf.type = "lowpass";
        lpf.frequency.setValueAtTime(340, now + knock.offset);

        gain.gain.setValueAtTime(0.0001, now + knock.offset);
        gain.gain.linearRampToValueAtTime(knock.peak, now + knock.offset + 0.004);
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          now + knock.offset + 0.052
        );

        osc.connect(lpf);
        lpf.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + knock.offset);
        osc.stop(now + knock.offset + 0.056);
      }
    } catch {
      // Ignore
    }
  });
}

/**
 * 8. Resonant metallic latch + shimmering major-9th chord:
 *    Mistake Vault 2-streak mastery lock-in & >=80% exam finish.
 */
export function playMasteryLockIn(): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;

      // Crisp metallic latch impulse
      const latch = ctx.createOscillator();
      const lGain = ctx.createGain();
      latch.type = "triangle";
      latch.frequency.setValueAtTime(jitter(2400), now);
      latch.frequency.exponentialRampToValueAtTime(jitter(1150), now + 0.018);
      lGain.gain.setValueAtTime(0.0001, now);
      lGain.gain.linearRampToValueAtTime(0.075, now + 0.002);
      lGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      latch.connect(lGain);
      lGain.connect(ctx.destination);
      latch.start(now);
      latch.stop(now + 0.025);

      // Warm Cmaj9 shimmer arpeggio
      const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
      chord.forEach((freq, i) => {
        const offset = 0.015 + i * 0.032;
        const dur = 0.34;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.055, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.015);
      });
    } catch {
      // Ignore
    }
  });
}

/**
 * 9a. Crisp terminal mechanical key switch click when hitting Run in Compiler / Lab.
 */
export function playCompileRun(): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;

      const noise = ctx.createBufferSource();
      noise.buffer = getPinkNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.setValueAtTime(jitter(2600), now);
      hp.Q.setValueAtTime(2.4, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
      noise.connect(hp);
      hp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now, Math.random() * 0.1, 0.018);

      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = "square";
      const lpf = ctx.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.frequency.setValueAtTime(1400, now);
      osc.frequency.setValueAtTime(jitter(540), now);
      osc.frequency.exponentialRampToValueAtTime(jitter(210), now + 0.016);
      oGain.gain.setValueAtTime(0.0001, now);
      oGain.gain.linearRampToValueAtTime(0.055, now + 0.0015);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      osc.connect(lpf);
      lpf.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.02);
    } catch {
      // Ignore
    }
  });
}

/**
 * 9b. Clean confirmation harmonic when live code execution exits 0 / passes.
 */
export function playCompilePass(): void {
  withAudioContext(false, (ctx) => {
    try {
      const now = ctx.currentTime;
      const notes = [
        { freq: jitter(659.25), offset: 0, dur: 0.11 }, // E5
        { freq: jitter(987.77), offset: 0.042, dur: 0.145 }, // B5
      ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, now + n.offset);
        gain.gain.setValueAtTime(0.0001, now + n.offset);
        gain.gain.linearRampToValueAtTime(0.08, now + n.offset + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.offset + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.offset);
        osc.stop(now + n.offset + n.dur + 0.01);
      }
    } catch {
      // Ignore
    }
  });
}

export const sound = {
  detent: playDetent,
  thock: playThock,
  toggle: playToggle,
  bloom: playBloom,
  cardFlip: playCardFlip,
  correct: playCorrect,
  wrong: playWrong,
  masteryLockIn: playMasteryLockIn,
  compileRun: playCompileRun,
  compilePass: playCompilePass,
  // Backwards-compatible aliases
  tick: playDetent,
  flip: playCardFlip,
  confirm: () => playCorrect(1),
  softError: playWrong,
};

export { playDetent as playTick };
