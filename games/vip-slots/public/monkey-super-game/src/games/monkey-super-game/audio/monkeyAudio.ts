/**
 * Dedicated procedural Web Audio API sound & jungle music engine for MONKEY SUPER GAME.
 */
class MonkeyAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgInterval: number | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  public startMusic(): void {
    if (this.muted || this.bgInterval !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Upbeat 2005-2007 tropical jungle marimba + bongo arcade loop (C major / Mixolydian)
    const marimbaNotes = [523.25, 659.25, 587.33, 783.99, 659.25, 523.25, 440.0, 587.33];
    const bassNotes = [130.81, 164.81, 196.0, 146.83];

    this.bgInterval = window.setInterval(() => {
      if (this.muted) return;
      const audio = this.ensureContext();
      if (!audio) return;

      const now = audio.currentTime;
      const mFreq = marimbaNotes[this.step % marimbaNotes.length];

      // Bouncy wooden marimba note
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(mFreq, now);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.2);

      // Syncopated jungle bongo percussion
      if (this.step % 2 === 0 || this.step % 4 === 3) {
        const bOsc = audio.createOscillator();
        const bGain = audio.createGain();
        const isHighBongo = this.step % 4 === 3;
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(isHighBongo ? 290 : 190, now);
        bOsc.frequency.exponentialRampToValueAtTime(isHighBongo ? 160 : 95, now + 0.09);
        bGain.gain.setValueAtTime(0.065, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        bOsc.connect(bGain);
        bGain.connect(audio.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.12);
      }

      if (this.step % 2 === 0) {
        const bass = audio.createOscillator();
        const bassGain = audio.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(bassNotes[(this.step / 2) % bassNotes.length], now);
        bassGain.gain.setValueAtTime(0.045, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        bass.connect(bassGain);
        bassGain.connect(audio.destination);
        bass.start(now);
        bass.stop(now + 0.24);
      }

      this.step++;
    }, 240);
  }

  public stopMusic(): void {
    if (this.bgInterval !== null) {
      window.clearInterval(this.bgInterval);
      this.bgInterval = null;
    }
  }

  public playMonkeyChirp(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Playful two-syllable monkey "ooh-aah!"
    [0, 0.12].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(i === 0 ? 480 : 620, t);
      osc.frequency.exponentialRampToValueAtTime(i === 0 ? 740 : 920, t + 0.08);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playRopeStretch(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(280, now + 0.35);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playRopeYank(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playFruitWin(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playHelmetClang(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Metallic hard-hat deflection ping
    [820, 1240].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 0.26);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public playAnvilBonk(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Heavy iron thud + comical dizzy warble
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sawtooth';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.28);
    thudGain.gain.setValueAtTime(0.18, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.32);

    // Dizzy cartoon boing
    const boing = ctx.createOscillator();
    const boingGain = ctx.createGain();
    boing.type = 'sine';
    boing.frequency.setValueAtTime(420, now + 0.14);
    boing.frequency.linearRampToValueAtTime(240, now + 0.55);
    boingGain.gain.setValueAtTime(0.09, now + 0.14);
    boingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    boing.connect(boingGain);
    boingGain.connect(ctx.destination);
    boing.start(now + 0.14);
    boing.stop(now + 0.6);
  }

  public playSuperVictory(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public dispose(): void {
    this.stopMusic();
  }
}

export const monkeyAudio = new MonkeyAudioEngine();
