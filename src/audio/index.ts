/**
 * Audio system using the native Web Audio API.
 * All sounds are generated procedurally — no external audio assets required.
 * AudioContext is started on first user interaction (autoplay policy).
 */

type SoundType = 'jump' | 'coin' | 'shield' | 'gameOver' | 'laneChange';

export class AudioManager {
  private readonly ctx: AudioContext;
  private readonly masterGain: GainNode;
  private musicSource: AudioBufferSourceNode | null = null;
  private musicBuffer: AudioBuffer | null = null;

  private soundEnabled = true;
  private musicEnabled = false;

  constructor() {
    const AudioContextCtor =
      window.AudioContext ||
      ((window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext as
        typeof AudioContext | undefined);
    if (!AudioContextCtor) {
      throw new Error('Web Audio API not supported');
    }
    this.ctx = new AudioContextCtor();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.5;
    this.masterGain.connect(this.ctx.destination);
  }

  /** Must be called after a user gesture to start the AudioContext. */
  init(): void {
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  get isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  get isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  toggleSound(): void {
    this.soundEnabled = !this.soundEnabled;
  }

  toggleMusic(): void {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  playSfx(type: SoundType): void {
    if (!this.soundEnabled) return;
    if (this.ctx.state === 'suspended') return;

    switch (type) {
      case 'jump':
        this._playJump();
        break;
      case 'coin':
        this._playCoin();
        break;
      case 'shield':
        this._playShield();
        break;
      case 'gameOver':
        this._playGameOver();
        break;
      case 'laneChange':
        this._playLaneChange();
        break;
    }
  }

  private _playJump(): void {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(440, t + 0.1);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  private _playCoin(): void {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(2400, t + 0.08);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  private _playShield(): void {
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const freq = 600 + i * 200;
      osc.frequency.setValueAtTime(freq, t + i * 0.05);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + i * 0.05 + 0.1);
      gain.gain.setValueAtTime(0.1, t + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.15);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + i * 0.05);
      osc.stop(t + i * 0.05 + 0.15);
    }
  }

  private _playGameOver(): void {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(100, t + 1);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 1);
  }

  private _playLaneChange(): void {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.linearRampToValueAtTime(450, t + 0.05);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  private startMusic(): void {
    this.stopMusic();
    this.musicBuffer = this._generateMusicBuffer();
    const source = this.ctx.createBufferSource();
    source.buffer = this.musicBuffer;
    source.loop = true;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.18;

    source.connect(gain);
    gain.connect(this.masterGain);

    this.musicSource = source;
    source.start(0);
  }

  private stopMusic(): void {
    if (this.musicSource) {
      try {
        this.musicSource.stop();
      } catch {
        /* source may already be stopped */
      }
      this.musicSource = null;
    }
    this.musicBuffer = null;
  }

  /** Generate a simple looping electronic background track procedurally. */
  private _generateMusicBuffer(): AudioBuffer {
    const sampleRate = this.ctx.sampleRate;
    const duration = 4; // seconds, loops seamlessly
    const length = sampleRate * duration;
    const buffer = this.ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      const pan = ch === 0 ? -0.3 : 0.3;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const phase = t % duration;
        const bass = Math.sin(2 * Math.PI * 110 * phase) * 0.15;
        // Arpeggio
        const note = Math.sin(2 * Math.PI * 440 * phase) * 0.05;
        const hihat = (Math.floor(phase / 0.12) % 2) * 0.02;
        data[i] = (bass + note + hihat) * (1 - Math.abs(pan));
      }
    }
    return buffer;
  }

  dispose(): void {
    this.stopMusic();
    this.masterGain.disconnect();
    this.ctx.close();
  }
}
