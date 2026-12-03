export class AudioManager {
  private ctx: AudioContext | null = null
  private readonly volume: number = 0.5
  private initialized: boolean = false

  init(): void {
    if (this.initialized) return
    try {
      this.ctx = new AudioContext()
      this.initialized = true
    } catch (e) {
      // AudioContext not available (e.g., Firefox in private mode, or user hasn't interacted)
      console.warn("AudioContext not available:", e)
    }
  }

  isInitialized(): boolean {
    return this.initialized && this.ctx?.state === "running"
  }

  private ensureContext(): void {
    if (!this.ctx) this.init()
  }

  play(name: string, url: string): void {
    if (!this.isInitialized()) return

    const request = new Request(url, { mode: "cors" })
    fetch(request)
      .then((res) => res.arrayBuffer())
      .then((buf) => this.ctx!.decodeAudioData(buf))
      .then((decoded) => {
        const source = this.ctx!.createBufferSource()
        source.buffer = decoded
        source.connect(this.ctx!.destination)
        source.start(0)
      })
      .catch((err) => {
        console.warn(`Failed to play audio "${name}":`, err)
      })
  }

  playCatch(): void {
    this.playTone(523.25, 0.08, "sine", 0.25)
    setTimeout(() => this.playTone(659.25, 0.1, "sine", 0.2), 50)
  }

  playMiss(): void {
    this.playTone(180, 0.18, "sawtooth", 0.2)
  }

  playStart(): void {
    this.playTone(440, 0.08, "triangle", 0.2)
    setTimeout(() => this.playTone(554.37, 0.08, "triangle", 0.2), 70)
    setTimeout(() => this.playTone(659.25, 0.12, "triangle", 0.2), 140)
  }

  playGameOver(): void {
    this.playTone(392, 0.15, "sawtooth", 0.2)
    setTimeout(() => this.playTone(311.13, 0.15, "sawtooth", 0.2), 150)
    setTimeout(() => this.playTone(261.63, 0.3, "sawtooth", 0.2), 300)
  }

  private playTone(freq: number, duration: number, type: OscillatorType, gainVal: number): void {
    this.ensureContext()
    if (!this.ctx) return
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {})
    }
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime)
    gain.gain.setValueAtTime(gainVal * this.volume, this.ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration)
    osc.connect(gain)
    gain.connect(this.ctx.destination)
    osc.start()
    osc.stop(this.ctx.currentTime + duration)
  }

  stopAll(): void {
    if (this.ctx) {
      this.ctx.suspend()
    }
  }

  resume(): Promise<void> {
    if (this.ctx && this.ctx.state === "suspended") {
      return this.ctx.resume()
    }
    return Promise.resolve()
  }
}