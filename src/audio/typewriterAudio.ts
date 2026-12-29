import type {SoundProfileId} from '../data/themes';

export type KeySoundKind = 'char' | 'space' | 'backspace' | 'shift' | 'enter' | 'bell' | 'mode';

class TypewriterAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 0.16);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public play(
    kind: KeySoundKind,
    profile: SoundProfileId,
    volume: number,
    bellEnabled: boolean,
  ) {
    if (volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.min(1, Math.max(0, volume)), now);
    master.connect(ctx.destination);

    // Subtle organic variation per keystroke
    const jitter = 0.92 + Math.random() * 0.16;

    const profileParams = {
      mechanical: {clickFreq: 1950, clickQ: 2.1, thumpFreq: 165, decay: 0.048, gain: 0.72, body: 0.34},
      'vintage-heavy': {clickFreq: 1420, clickQ: 1.6, thumpFreq: 118, decay: 0.068, gain: 0.85, body: 0.52},
      selectric: {clickFreq: 2650, clickQ: 3.1, thumpFreq: 215, decay: 0.036, gain: 0.68, body: 0.28},
      crisp: {clickFreq: 3150, clickQ: 2.8, thumpFreq: 245, decay: 0.032, gain: 0.62, body: 0.22},
      muted: {clickFreq: 880, clickQ: 1.2, thumpFreq: 132, decay: 0.042, gain: 0.38, body: 0.24},
    }[profile];

    const triggerNoise = (
      startOffset: number,
      freq: number,
      q: number,
      duration: number,
      gainAmt: number,
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now + startOffset);
      filter.Q.setValueAtTime(q, now + startOffset);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + startOffset);
      env.gain.exponentialRampToValueAtTime(gainAmt, now + startOffset + 0.0025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      src.connect(filter);
      filter.connect(env);
      env.connect(master);
      src.start(now + startOffset);
      src.stop(now + startOffset + duration + 0.01);
    };

    const triggerThump = (
      startOffset: number,
      startFreq: number,
      endFreq: number,
      duration: number,
      gainAmt: number,
    ) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(startFreq, now + startOffset);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + startOffset + duration);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + startOffset);
      env.gain.exponentialRampToValueAtTime(gainAmt, now + startOffset + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(env);
      env.connect(master);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.015);
    };

    const triggerBell = (startOffset: number, strength = 0.24) => {
      // Classic brass carriage bell harmonics
      const freqs = [2217, 4435, 6280];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + startOffset);
        const env = ctx.createGain();
        const peak = idx === 0 ? strength : idx === 1 ? strength * 0.35 : strength * 0.14;
        const ringDur = idx === 0 ? 0.95 : idx === 1 ? 0.48 : 0.24;
        env.gain.setValueAtTime(0.0001, now + startOffset);
        env.gain.exponentialRampToValueAtTime(peak, now + startOffset + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + ringDur);
        osc.connect(env);
        env.connect(master);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + ringDur + 0.02);
      });
    };

    if (kind === 'bell') {
      triggerBell(0, 0.3);
      return;
    }

    if (kind === 'char') {
      // Initial metal strike against ribbon/platen
      triggerNoise(0, profileParams.clickFreq * jitter, profileParams.clickQ, profileParams.decay, profileParams.gain);
      // Secondary micro-rattle of typebar settling
      triggerNoise(0.018, profileParams.clickFreq * 1.45 * jitter, 2.4, 0.024, profileParams.gain * 0.34);
      // Wooden desk / chassis resonance thump
      triggerThump(0, profileParams.thumpFreq * jitter, 58, 0.055, profileParams.body);
      return;
    }

    if (kind === 'space') {
      // Deeper hollow wooden spacebar thump
      triggerNoise(0, 920 * jitter, 1.3, 0.068, profileParams.gain * 0.65);
      triggerThump(0, 118 * jitter, 46, 0.088, profileParams.body * 1.2);
      triggerNoise(0.028, 1280 * jitter, 1.8, 0.032, profileParams.gain * 0.28);
      return;
    }

    if (kind === 'backspace') {
      // Mechanical ratchet pull-back click
      triggerNoise(0, 1150 * jitter, 2.2, 0.04, profileParams.gain * 0.68);
      triggerThump(0, 148 * jitter, 72, 0.048, profileParams.body * 0.85);
      triggerNoise(0.022, 1650 * jitter, 3.0, 0.02, profileParams.gain * 0.32);
      return;
    }

    if (kind === 'shift' || kind === 'mode') {
      // Heavy carriage shift latch
      triggerNoise(0, 1020 * jitter, 1.8, 0.046, profileParams.gain * 0.56);
      triggerThump(0, 125 * jitter, 52, 0.062, profileParams.body * 0.9);
      return;
    }

    if (kind === 'enter') {
      // Carriage return bell + crisp mechanical zip slide
      if (bellEnabled) {
        triggerBell(0.015, 0.24);
      }
      // Lever clunk
      triggerNoise(0, 1250 * jitter, 1.6, 0.055, profileParams.gain * 0.72);
      triggerThump(0, 142 * jitter, 52, 0.075, profileParams.body * 1.05);
      // Ratchet zip (4 rapid micro-ticks sliding back)
      for (let i = 0; i < 4; i++) {
        triggerNoise(0.055 + i * 0.034, (1700 + i * 260) * jitter, 2.5, 0.022, profileParams.gain * 0.28);
      }
      return;
    }
  }
}

export const typewriterAudio = new TypewriterAudioEngine();
