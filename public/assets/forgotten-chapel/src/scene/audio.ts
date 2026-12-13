// Procedural Web Audio API synthesizer for metal detector, digging, and Polissya forest ambience

export class PolissyaAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastBeepTime = 0;
  private pinpointOsc: OscillatorNode | null = null;
  private pinpointGain: GainNode | null = null;
  private windNode: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.startAmbientWind();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(muted ? 0 : 0.045, this.ctx.currentTime, 0.15);
    }
    if (muted) {
      this.stopPinpoint();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private startAmbientWind(): void {
    if (!this.ctx || this.windNode) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 2.5;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.045;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();

    this.windNode = src;
    this.windGain = gain;
  }

  public updateDetectorSignal(signal: number, vdi: number, pinpoint: boolean, nowSec: number): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') {
      this.stopPinpoint();
      return;
    }

    if (pinpoint && signal > 0.08) {
      if (!this.pinpointOsc || !this.pinpointGain) {
        this.pinpointOsc = this.ctx.createOscillator();
        this.pinpointGain = this.ctx.createGain();
        this.pinpointOsc.type = 'triangle';
        this.pinpointGain.gain.value = 0.0;
        this.pinpointOsc.connect(this.pinpointGain);
        this.pinpointGain.connect(this.ctx.destination);
        this.pinpointOsc.start();
      }
      const freq = 260 + signal * 780;
      this.pinpointOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.04);
      this.pinpointGain.gain.setTargetAtTime(0.03 + signal * 0.09, this.ctx.currentTime, 0.04);
      return;
    } else {
      this.stopPinpoint();
    }

    if (signal < 0.14) return;

    // Beep cadence speeds up with stronger signal
    const interval = Math.max(0.085, 0.52 - signal * 0.43);
    if (nowSec - this.lastBeepTime < interval) return;
    this.lastBeepTime = nowSec;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // Iron grunt (low VDI < 45) vs crisp non-ferrous high tone
    if (vdi < 45) {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165 + signal * 45, t);
    } else if (vdi < 75) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520 + signal * 160, t);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(780 + signal * 260, t);
    }

    const dur = 0.065 + signal * 0.04;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.06 + signal * 0.08, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  public stopPinpoint(): void {
    if (this.pinpointGain && this.ctx) {
      this.pinpointGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
    }
    if (this.pinpointOsc) {
      try {
        this.pinpointOsc.stop(this.ctx ? this.ctx.currentTime + 0.06 : 0);
      } catch {
        // ignore already stopped
      }
      this.pinpointOsc = null;
      this.pinpointGain = null;
    }
  }

  public playDigSound(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;

    // Crunchy soil burst via filtered noise
    const dur = 0.28;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.exp((-i / len) * 4.5);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, t);
    filter.frequency.exponentialRampToValueAtTime(220, t + dur);
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  public playDiscoveryChime(rarity: 'common' | 'rare' | 'epic' | 'legendary'): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes =
      rarity === 'legendary'
        ? [523.25, 659.25, 783.99, 1046.5]
        : rarity === 'epic'
          ? [587.33, 739.99, 880.0, 1174.66]
          : rarity === 'rare'
            ? [493.88, 659.25, 880.0]
            : [440.0, 587.33];

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const start = t + idx * 0.085;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  public playFootstep(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.075);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 6.0);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380 + Math.random() * 140;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.08;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  public dispose(): void {
    this.stopPinpoint();
    if (this.windNode) {
      try {
        this.windNode.stop();
      } catch {
        // ignore
      }
      this.windNode = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
