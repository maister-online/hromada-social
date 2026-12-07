import type { AudioSettings, ScreenView } from '../types/slot';

type MusicMode = 'none' | 'lobby' | 'aztec_gold' | 'crazy_monkey' | 'aztec_bonus' | 'monkey_bonus';

class VipSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private settings: AudioSettings = { volume: 0.65, muted: false };
  private currentMusic: MusicMode = 'none';
  private musicTimer: number | null = null;
  private stepIndex = 0;

  constructor() {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem('dp_vip_slots_audio_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.volume === 'number' && typeof parsed.muted === 'boolean') {
            this.settings = {
              volume: Math.max(0, Math.min(1, parsed.volume)),
              muted: parsed.muted,
            };
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.value = 0.24;
      this.sfxGain.gain.value = 0.84;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyMasterVolume();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyMasterVolume(): void {
    if (!this.masterGain || !this.ctx) return;
    const target = this.settings.muted ? 0 : this.settings.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
  }

  private routeWithPan(ctx: AudioContext, node: AudioNode, targetGain: GainNode, pan = 0): void {
    const clampedPan = Math.max(-0.9, Math.min(0.9, pan));
    if (clampedPan !== 0 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clampedPan;
      node.connect(panner);
      panner.connect(targetGain);
    } else {
      node.connect(targetGain);
    }
  }

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  setSettings(next: AudioSettings): void {
    this.settings = {
      volume: Math.max(0, Math.min(1, next.volume)),
      muted: next.muted,
    };
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem('dp_vip_slots_audio_v1', JSON.stringify(this.settings));
      } catch {
        // ignore
      }
    }
    this.applyMasterVolume();
  }

  unlock(): void {
    this.ensureContext();
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainVal: number,
    target: 'sfx' | 'music' = 'sfx',
    delay = 0,
    freqEnd?: number,
    pan = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.musicGain) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.02, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    this.routeWithPan(ctx, g, target === 'music' ? this.musicGain : this.sfxGain, pan);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(
    duration: number,
    filterFreq: number,
    gainVal: number,
    delay = 0,
    pan = 0,
    q = 1.4
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const bufferSize = Math.max(64, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.value = gainVal;

    src.connect(filter);
    filter.connect(g);
    this.routeWithPan(ctx, g, this.sfxGain, pan);
    src.start(ctx.currentTime + delay);
  }

  startMusic(mode: MusicMode): void {
    if (this.currentMusic === mode) return;
    this.stopMusic();
    this.currentMusic = mode;
    this.stepIndex = 0;
    if (mode === 'none') return;

    const tickMs =
      mode === 'aztec_gold'
        ? 460
        : mode === 'aztec_bonus'
        ? 330
        : mode === 'crazy_monkey'
        ? 290
        : mode === 'monkey_bonus'
        ? 230
        : 900;

    this.musicTimer = window.setInterval(() => {
      if (this.settings.muted || !this.ctx || this.ctx.state !== 'running') return;
      this.playMusicStep(mode, this.stepIndex++);
    }, tickMs);
  }

  syncMusicForScreen(screen: ScreenView, inBonus = false): void {
    if (screen === 'lobby') this.startMusic('lobby');
    else if (screen === 'aztec_gold') this.startMusic(inBonus ? 'aztec_bonus' : 'aztec_gold');
    else this.startMusic(inBonus ? 'monkey_bonus' : 'crazy_monkey');
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentMusic = 'none';
  }

  private playMusicStep(mode: MusicMode, step: number): void {
    if (mode === 'lobby') {
      const chords = [
        [220, 277.18, 329.63],
        [196, 246.94, 293.66],
        [174.61, 220, 261.63],
        [164.81, 207.65, 246.94],
      ];
      const chord = chords[Math.floor(step / 2) % chords.length];
      if (step % 2 === 0) {
        chord.forEach((f, idx) =>
          this.tone(f, 1.6, 'sine', 0.08, 'music', idx * 0.04, undefined, (idx - 1) * 0.25)
        );
      }
      return;
    }

    if (mode === 'aztec_gold' || mode === 'aztec_bonus') {
      const bassNotes = [110, 110, 130.81, 98];
      const fluteNotes = [440, 523.25, 587.33, 659.25, 587.33, 523.25, 440, 392];
      if (step % 2 === 0) {
        this.tone(
          bassNotes[Math.floor(step / 2) % bassNotes.length],
          0.32,
          'triangle',
          0.16,
          'music',
          0,
          65
        );
      }
      if (step % 4 === 1 || (mode === 'aztec_bonus' && step % 2 === 1)) {
        const note = fluteNotes[(step + (mode === 'aztec_bonus' ? 2 : 0)) % fluteNotes.length];
        this.tone(note, 0.36, 'sine', 0.09, 'music', 0, undefined, Math.sin(step * 0.7) * 0.35);
      }
      return;
    }

    if (mode === 'crazy_monkey' || mode === 'monkey_bonus') {
      const marimba = [329.63, 392, 440, 523.25, 440, 392, 329.63, 293.66];
      const note = marimba[step % marimba.length] * (mode === 'monkey_bonus' ? 1.25 : 1);
      if (step % 2 === 0) {
        this.tone(150, 0.14, 'sine', 0.14, 'music', 0, 95);
      }
      this.tone(note, 0.16, 'triangle', 0.11, 'music', 0, undefined, Math.cos(step * 0.8) * 0.35);
      if (step % 4 === 3) {
        this.tone(note * 1.5, 0.12, 'sine', 0.07, 'music', 0.08);
      }
    }
  }

  // Mechanical cabinet button: short plastic travel, switch click and metal panel resonance.
  playUiClick(): void {
    this.noiseBurst(0.018, 2600, 0.12, 0, 0, 2.8);
    this.tone(920, 0.035, 'square', 0.10, 'sfx', 0, 520);
    this.tone(185, 0.075, 'triangle', 0.13, 'sfx', 0.008, 105);
    this.tone(1480, 0.045, 'sine', 0.045, 'sfx', 0.012, 980);
  }

  playStartButton(): void {
    // Heavy arcade switch followed by the cabinet's low motor relay.
    this.noiseBurst(0.035, 1800, 0.20, 0, 0, 2.4);
    this.tone(118, 0.22, 'sawtooth', 0.24, 'sfx', 0.015, 52);
    this.tone(740, 0.085, 'square', 0.13, 'sfx', 0.02, 390);
    this.tone(196, 0.18, 'triangle', 0.16, 'sfx', 0.08, 92);
  }

  playDoubleButton(): void {
    this.noiseBurst(0.025, 2300, 0.16, 0, 0, 2.6);
    [392, 523.25, 659.25].forEach((f, i) =>
      this.tone(f, 0.16, 'triangle', 0.17, 'sfx', 0.025 + i * 0.055, f * 1.18)
    );
  }

  playCardHover(): void {
    this.tone(520, 0.045, 'sine', 0.07);
  }

  playSpinStart(theme: 'aztec' | 'monkey'): void {
    if (theme === 'aztec') {
      this.noiseBurst(0.10, 520, 0.22, 0, 0, 1.2);
      this.tone(92, 0.34, 'sawtooth', 0.30, 'sfx', 0, 38);
      this.tone(185, 0.20, 'triangle', 0.20, 'sfx', 0.035, 72);
      this.tone(740, 0.10, 'square', 0.07, 'sfx', 0.025, 420);
    } else {
      this.noiseBurst(0.045, 1500, 0.14, 0, 0, 2.0);
      this.tone(146, 0.25, 'triangle', 0.25, 'sfx', 0, 66);
      this.tone(294, 0.16, 'sawtooth', 0.12, 'sfx', 0.025, 540);
      this.tone(440, 0.12, 'triangle', 0.10, 'sfx', 0.07, 720);
    }
  }

  playReelTick(theme: 'aztec' | 'monkey'): void {
    if (theme === 'aztec') {
      this.tone(240, 0.03, 'square', 0.035);
    } else {
      this.tone(410, 0.028, 'triangle', 0.04);
    }
  }

  playReelStop(reelIndex: number, theme: 'aztec' | 'monkey', isTeaser = false): void {
    const pan = (reelIndex - 2) * 0.32;
    if (theme === 'aztec') {
      const pitch = 105 + reelIndex * 16;
      this.tone(pitch, 0.15, 'triangle', 0.35, 'sfx', 0, 58, pan);
      this.noiseBurst(0.08, 320 + reelIndex * 60, 0.22, 0, pan);
      if (isTeaser) {
        this.tone(660 + reelIndex * 110, 0.28, 'sine', 0.25, 'sfx', 0.02, undefined, pan);
      }
    } else {
      const pitch = 210 + reelIndex * 32;
      this.tone(pitch, 0.11, 'sine', 0.3, 'sfx', 0, pitch * 0.65, pan);
      if (isTeaser) {
        this.tone(587 + reelIndex * 90, 0.22, 'triangle', 0.22, 'sfx', 0.02, undefined, pan);
      }
    }
  }

  playWin(isBigWin: boolean, theme: 'aztec' | 'monkey'): void {
    if (theme === 'aztec') {
      const notes = isBigWin
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const pan = ((idx % 3) - 1) * 0.3;
        this.tone(f, isBigWin ? 0.45 : 0.24, 'triangle', 0.24, 'sfx', idx * 0.07, undefined, pan);
        this.tone(f * 2, 0.22, 'sine', 0.1, 'sfx', idx * 0.07 + 0.02, undefined, -pan);
      });
    } else {
      const notes = isBigWin
        ? [440, 554.37, 659.25, 880, 1108.73, 1318.5]
        : [392, 493.88, 587.33, 783.99];
      notes.forEach((f, idx) => {
        const pan = ((idx % 3) - 1) * 0.3;
        this.tone(f, 0.2, 'sine', 0.25, 'sfx', idx * 0.065, undefined, pan);
      });
    }
  }

  playBonusTrigger(theme: 'aztec' | 'monkey'): void {
    if (theme === 'aztec') {
      this.noiseBurst(0.45, 220, 0.35);
      [220, 329.63, 440, 659.25, 880].forEach((f, i) => {
        this.tone(f, 0.65, 'triangle', 0.24, 'sfx', i * 0.09, undefined, (i - 2) * 0.2);
      });
    } else {
      [0, 0.14, 0.28, 0.44].forEach((d, idx) => {
        const base = idx === 3 ? 620 : 480 + idx * 55;
        this.tone(base, 0.11, 'sine', 0.28, 'sfx', d, base * 1.45, (idx % 2 === 0 ? -1 : 1) * 0.25);
      });
    }
  }

  playRopePull(ropeIndex: number): void {
    const pan = (ropeIndex - 2) * 0.34;
    this.noiseBurst(0.11, 680, 0.16, 0, pan, 2.2);
    this.tone(190, 0.16, 'triangle', 0.18, 'sfx', 0, 340, pan);
  }

  playMonkeyJump(ropeIndex = 2): void {
    const pan = (ropeIndex - 2) * 0.34;
    this.tone(260, 0.18, 'sine', 0.26, 'sfx', 0, 620, pan);
    this.tone(390, 0.12, 'triangle', 0.12, 'sfx', 0.05, 740, pan);
  }

  playMonkeyBanana(ropeIndex = 2): void {
    const pan = (ropeIndex - 2) * 0.34;
    // Soft canopy leaf drop + upbeat banana arcade arpeggio
    this.noiseBurst(0.08, 1200, 0.14, 0, pan, 1.8);
    this.tone(523.25, 0.12, 'triangle', 0.26, 'sfx', 0.02, undefined, pan);
    this.tone(659.25, 0.14, 'triangle', 0.26, 'sfx', 0.09, undefined, pan * 0.8);
    this.tone(783.99, 0.22, 'sine', 0.28, 'sfx', 0.16, undefined, pan * 0.6);
    this.tone(1046.5, 0.26, 'sine', 0.16, 'sfx', 0.22, undefined, pan * 0.4);
  }

  playMonkeyObstacle(
    blockedByHelmet: boolean,
    itemType: 'coconut' | 'brick' | 'anvil' = 'anvil',
    ropeIndex = 2
  ): void {
    const pan = (ropeIndex - 2) * 0.34;
    if (blockedByHelmet) {
      // Heavy object strikes yellow construction helmet: metallic clang + ricochet!
      const ringFreq = itemType === 'anvil' ? 1120 : itemType === 'brick' ? 880 : 760;
      this.noiseBurst(0.08, 1900, 0.28, 0, pan, 3.0);
      this.tone(ringFreq, 0.28, 'square', 0.19, 'sfx', 0, ringFreq * 0.72, pan);
      this.tone(ringFreq * 1.48, 0.34, 'sine', 0.24, 'sfx', 0.02, undefined, pan);
      this.tone(1820, 0.22, 'triangle', 0.12, 'sfx', 0.07, 1240, pan * -0.5);
    } else {
      // Unprotected impact + retro dizzy stars descending warble
      if (itemType === 'anvil') {
        this.tone(135, 0.32, 'sawtooth', 0.28, 'sfx', 0, 48, pan);
        this.tone(920, 0.18, 'square', 0.11, 'sfx', 0.01, 410, pan);
      } else if (itemType === 'brick') {
        this.tone(175, 0.24, 'sawtooth', 0.25, 'sfx', 0, 62, pan);
        this.noiseBurst(0.22, 420, 0.3, 0, pan, 1.2);
      } else {
        this.tone(240, 0.2, 'triangle', 0.28, 'sfx', 0, 82, pan);
        this.noiseBurst(0.14, 340, 0.24, 0, pan, 1.5);
      }
      [587.33, 493.88, 415.3, 329.63].forEach((f, idx) => {
        this.tone(f, 0.14, 'sine', 0.14, 'sfx', 0.15 + idx * 0.085, f * 0.88, pan);
      });
    }
  }

  playSuperTabletSelect(isTreasure: boolean, tabletSide: 0 | 1): void {
    const pan = tabletSide === 0 ? -0.5 : 0.5;
    // Stone tablet crack & fracture rumble
    this.noiseBurst(0.26, 290, 0.32, 0, pan, 1.1);
    this.tone(130, 0.22, 'triangle', 0.26, 'sfx', 0, 68, pan);

    if (isTreasure) {
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, idx) => {
        this.tone(f, 0.38, 'triangle', 0.24, 'sfx', 0.14 + idx * 0.065, undefined, pan * 0.6);
        this.tone(f * 2, 0.24, 'sine', 0.12, 'sfx', 0.16 + idx * 0.065, undefined, -pan * 0.4);
      });
    } else {
      [293.66, 261.63, 220, 174.61].forEach((f, idx) => {
        this.tone(f, 0.24, 'sawtooth', 0.14, 'sfx', 0.14 + idx * 0.11, f * 0.9, pan);
      });
    }
  }

  playDrumTick(step: number): void {
    const freq = 340 + (step % 5) * 35;
    this.tone(freq, 0.045, 'triangle', 0.14);
    this.noiseBurst(0.025, 1100, 0.09, 0, 0, 2.0);
  }

  playDrumStop(multiplier: number): void {
    this.noiseBurst(0.22, 480, 0.24);
    const base = 392 + multiplier * 40;
    [base, base * 1.25, base * 1.5, base * 2].forEach((f, i) => {
      this.tone(f, 0.4, 'triangle', 0.22, 'sfx', i * 0.07);
    });
  }

  playPyramidReveal(isDiamond: boolean, idx = 2): void {
    const pan = ((idx % 3) - 1) * 0.45;
    if (isDiamond) {
      this.noiseBurst(0.32, 1600, 0.25, 0, pan, 1.5);
      [587.33, 739.99, 880, 1174.66, 1479.98, 1760].forEach((f, i) => {
        this.tone(f, 0.48, 'sine', 0.24, 'sfx', i * 0.065, undefined, pan * 0.5);
        this.tone(f * 0.5, 0.42, 'triangle', 0.14, 'sfx', i * 0.065, undefined, -pan * 0.3);
      });
    } else {
      this.noiseBurst(0.16, 420, 0.22, 0, pan);
      this.tone(330, 0.22, 'triangle', 0.24, 'sfx', 0, undefined, pan);
      this.tone(495, 0.28, 'sine', 0.22, 'sfx', 0.09, undefined, pan);
    }
  }

  playDiamondCellReveal(
    outcome: 'treasure' | 'dragon' | 'shaman' | 'cobra',
    colIdx = 2
  ): void {
    const pan = (colIdx - 2) * 0.34;
    if (outcome === 'cobra') {
      // Serpent rattle hiss + tense descending sting
      this.noiseBurst(0.28, 3400, 0.3, 0, pan, 2.6);
      this.tone(311.13, 0.22, 'sawtooth', 0.2, 'sfx', 0.03, 140, pan);
      this.tone(233.08, 0.32, 'sawtooth', 0.18, 'sfx', 0.16, 110, pan);
      return;
    }

    if (outcome === 'shaman') {
      // Whole-row lightning sweep across stereo field
      this.noiseBurst(0.34, 1100, 0.26, 0, pan, 1.6);
      [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        const sweepPan = -0.65 + (i / 6) * 1.3;
        this.tone(f, 0.42, 'sine', 0.22, 'sfx', i * 0.05, undefined, sweepPan);
      });
      return;
    }

    if (outcome === 'dragon') {
      // Golden Dragon roar + imperial chord
      this.noiseBurst(0.4, 340, 0.34, 0, pan, 0.9);
      this.tone(155, 0.35, 'sawtooth', 0.22, 'sfx', 0, 95, pan);
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.tone(f, 0.55, 'triangle', 0.24, 'sfx', 0.1 + i * 0.06, undefined, (i - 2) * 0.25);
      });
      return;
    }

    // Standard sandstone block fracture + treasure chime
    this.noiseBurst(0.1, 520, 0.22, 0, pan);
    this.tone(440, 0.16, 'triangle', 0.22, 'sfx', 0.02, undefined, pan);
    this.tone(659.25, 0.24, 'sine', 0.2, 'sfx', 0.09, undefined, pan);
  }

  playCardFlip(): void {
    this.noiseBurst(0.06, 1600, 0.16);
    this.tone(420, 0.07, 'triangle', 0.14);
  }

  playShamanReveal(): void {
    this.playDiamondCellReveal('shaman', 2);
  }

  playWinRollupTick(progress: number): void {
    const freq = 660 + Math.min(1, Math.max(0, progress)) * 520;
    this.tone(freq, 0.035, 'sine', 0.065);
  }

  playJackpotWin(tier: 'mini' | 'minor' | 'major' | 'grand'): void {
    const notes =
      tier === 'grand' || tier === 'major'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0]
        : [440, 554.37, 659.25, 880, 1108.73, 1318.51];
    this.noiseBurst(0.35, 1100, 0.25);
    notes.forEach((f, idx) => {
      const pan = ((idx % 4) - 1.5) * 0.28;
      this.tone(f, 0.55, 'triangle', 0.26, 'sfx', idx * 0.08, undefined, pan);
      this.tone(f * 1.5, 0.35, 'sine', 0.12, 'sfx', idx * 0.08 + 0.03, undefined, -pan);
    });
  }
}

export const soundEngine = new VipSoundEngine();
