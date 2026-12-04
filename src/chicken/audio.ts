export class ChickenAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null

  resume(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.22
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === "suspended") void this.ctx.resume()
  }

  private tone(freq: number, duration: number, type: OscillatorType, volume: number, endFreq?: number, delay = 0): void {
    if (!this.ctx || !this.master) return
    const start = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), start + duration)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(gain)
    gain.connect(this.master)
    osc.start(start)
    osc.stop(start + duration + 0.02)
  }

  coin(streak: number): void {
    const step = Math.min(streak, 12)
    const freq = 620 * Math.pow(2, step / 12)
    this.tone(freq, 0.12, "triangle", 0.5, freq * 1.5)
  }

  boost(): void {
    for (const [i, f] of [523, 659, 784, 1046].entries()) this.tone(f, 0.16, "triangle", 0.4, f * 1.02, i * 0.045)
  }

  bonk(): void {
    this.tone(220, 0.28, "sawtooth", 0.45, 55)
    this.tone(110, 0.22, "square", 0.25, 40, 0.02)
  }

  fanfare(): void {
    const chord = [523, 659, 784, 1046]
    for (const [i, f] of chord.entries()) this.tone(f, 1.1, "sawtooth", 0.22, f, i * 0.06)
    for (let i = 0; i < 14; i++) this.tone(1200 + Math.random() * 900, 0.09, "sine", 0.16, undefined, 0.5 + i * 0.07)
  }

  dispose(): void {
    if (this.ctx) void this.ctx.close()
    this.ctx = null
    this.master = null
  }
}
