export type MusicMode = 'none' | 'menu' | 'fight';

class BoxingSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicMuted = false;
  private musicMode: MusicMode = 'none';
  private musicTimer: number | null = null;
  private stepIndex = 0;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusicLoop();
    } else if (this.musicMode !== 'none' && !this.musicMuted) {
      this.startMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicMuted(muted: boolean) {
    this.musicMuted = muted;
    if (muted) {
      this.stopMusicLoop();
    } else if (this.musicMode !== 'none' && !this.muted) {
      this.startMusicLoop();
    }
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setMusicMode(mode: MusicMode) {
    if (this.musicMode === mode && this.musicTimer !== null) return;
    this.musicMode = mode;
    this.stepIndex = 0;
    this.stopMusicLoop();
    if (mode !== 'none' && !this.muted && !this.musicMuted) {
      this.startMusicLoop();
    }
  }

  public unlockAudio() {
    const ctx = this.ensureContext();
    if (ctx && this.musicMode !== 'none' && !this.muted && !this.musicMuted && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.noiseBuffer && this.ctx) {
      const length = this.ctx.sampleRate * 1.5;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    return this.ctx;
  }

  private startMusicLoop() {
    if (this.musicTimer !== null) return;
    const stepMs = this.musicMode === 'fight' ? 120 : 156; // 125 BPM fight vs 96 BPM menu (16th notes)

    this.musicTimer = window.setInterval(() => {
      if (this.muted || this.musicMuted || this.musicMode === 'none') {
        this.stopMusicLoop();
        return;
      }
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const step = this.stepIndex % 16;
      this.stepIndex++;

      if (this.musicMode === 'menu') {
        this.playMenuStep(ctx, step);
      } else if (this.musicMode === 'fight') {
        this.playFightStep(ctx, step);
      }
    }, stepMs);
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playSynthKick(ctx: AudioContext, vol = 0.22) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  private playSynthSnare(ctx: AudioContext, vol = 0.1) {
    if (!this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.12);
  }

  private playSynthHat(ctx: AudioContext, vol = 0.035) {
    if (!this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.045);
  }

  private playSynthBass(ctx: AudioContext, freq: number, dur = 0.18, vol = 0.11) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private playBrassStab(ctx: AudioContext, freqs: number[], dur = 0.35, vol = 0.045) {
    const now = ctx.currentTime;
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  }

  private playMenuStep(ctx: AudioContext, step: number) {
    // Moody 96 BPM championship walkout hip-hop/cinematic beat (C minor)
    if (step === 0 || step === 6 || step === 10) {
      this.playSynthKick(ctx, 0.17);
    }
    if (step === 4 || step === 12) {
      this.playSynthSnare(ctx, 0.075);
    }
    if (step % 2 === 0) {
      this.playSynthHat(ctx, 0.022);
    }

    const bar = Math.floor(this.stepIndex / 16) % 4;
    const bassRoot = bar < 2 ? 65.41 : bar === 2 ? 51.91 : 58.27; // C2 -> G#1 -> A#1
    if (step === 0 || step === 10) {
      this.playSynthBass(ctx, bassRoot, 0.28, 0.09);
    }

    if (step === 0 && bar % 2 === 0) {
      this.playBrassStab(ctx, [130.81, 155.56, 196.0], 0.55, 0.032); // Cm triad
    } else if (step === 0 && bar === 2) {
      this.playBrassStab(ctx, [103.83, 130.81, 155.56], 0.55, 0.032); // G# maj
    }
  }

  private playFightStep(ctx: AudioContext, step: number) {
    // Intense 125 BPM fight groove
    if (step === 0 || step === 4 || step === 8 || step === 12 || step === 14) {
      this.playSynthKick(ctx, 0.2);
    }
    if (step === 4 || step === 12) {
      this.playSynthSnare(ctx, 0.095);
    }
    this.playSynthHat(ctx, step % 2 === 0 ? 0.035 : 0.018);

    const bar = Math.floor(this.stepIndex / 16) % 4;
    const root = bar === 0 ? 65.41 : bar === 1 ? 65.41 : bar === 2 ? 58.27 : 61.74;
    if (step % 2 === 0) {
      const oct = step % 4 === 2 ? 2 : 1;
      this.playSynthBass(ctx, root * oct, 0.14, 0.085);
    }

    // Driving championship synth lead accents
    if (step === 0 || step === 6 || step === 12) {
      const chord =
        bar < 2
          ? [261.63, 311.13]
          : bar === 2
            ? [233.08, 293.66]
            : [246.94, 293.66];
      this.playBrassStab(ctx, chord, 0.22, 0.028);
    }
  }

  public playBell(rings = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const partials = [880, 1320, 1765, 2340, 3120];
    for (let r = 0; r < rings; r++) {
      const start = ctx.currentTime + r * 0.24;
      partials.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        const amp = 0.18 / (idx + 1);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(amp, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.35);
      });
    }
  }

  public playWhoosh(pitchMultiplier = 1) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420 * pitchMultiplier, now);
    filter.frequency.exponentialRampToValueAtTime(
      1150 * pitchMultiplier,
      now + 0.07,
    );
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.16);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.18);
  }

  public playImpact(power = 1, isCounter = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isCounter ? 185 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.15);

    oscGain.gain.setValueAtTime(Math.min(0.6, 0.34 * power), now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isCounter ? 1750 : 1200, now);
      filter.Q.value = 1.2;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(Math.min(0.48, 0.27 * power), now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.1);
    }

    if (isCounter) {
      const chime = ctx.createOscillator();
      const cGain = ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(680, now);
      chime.frequency.exponentialRampToValueAtTime(1040, now + 0.12);
      cGain.gain.setValueAtTime(0.14, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      chime.connect(cGain);
      cGain.connect(ctx.destination);
      chime.start(now);
      chime.stop(now + 0.24);
    }
  }

  public playBlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playCrowdCheer(intensity = 0.6) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.linearRampToValueAtTime(1150, now + 0.35);
    filter.frequency.linearRampToValueAtTime(520, now + 1.25);
    filter.Q.value = 0.85;

    const gain = ctx.createGain();
    const peak = Math.min(0.25, 0.15 * intensity);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 1.4);
  }
}

export const soundEngine = new BoxingSoundEngine();
