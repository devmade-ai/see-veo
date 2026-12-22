// Tiny Web Audio square-wave blips.

export class Blipper {
  private ctx: AudioContext | null = null

  play(freq: number): void {
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      const a = this.ctx ?? (this.ctx = new Ctor())
      if (a.state === 'suspended') void a.resume()
      const o = a.createOscillator()
      const g = a.createGain()
      o.type = 'square'
      o.frequency.value = freq
      o.connect(g)
      g.connect(a.destination)
      const t = a.currentTime
      g.gain.setValueAtTime(0.04, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
      o.start(t)
      o.stop(t + 0.11)
    } catch {
      /* Web Audio unavailable — the game stays silent */
    }
  }

  close(): void {
    // close() rejects only if the context is already closed, which is the goal anyway.
    this.ctx?.close().catch(() => undefined)
    this.ctx = null
  }
}
