// Requirement: A full side-scrolling platformer behind the CV.
// Approach: The engine owns the frame loop, camera, score HUD and audio; the rules live
//   in physics.ts and drawing in render.ts. React is told about flags and finds through
//   callbacks and owns what is on screen, so nothing re-renders at 60fps.
// Alternatives considered:
//   - Game state in React: Rejected — re-rendering the tree every frame is wasteful.

import { Blipper } from './audio'
import { buildLevel, type Level, type Reveal } from './level'
import { createWorld, step, warpToFlag, type GameEvent, type Input, type World } from './physics'
import { drawFrame, GROUND_OFFSET, readPalette, type Palette } from './render'

export interface EngineOptions {
  /** Read live so toggling sound doesn't require re-creating the engine. */
  isSoundOn: () => boolean
  /** When true: the camera snaps and nothing loops on its own. */
  prefersReducedMotion: boolean
  onFlag: (index: number) => void
  onReveal: (content: Reveal) => void
  onFirstMove: () => void
}

const HI_STORAGE_KEY = 'jt-cv-hi'
const COIN_POINTS = 10
const FIND_POINTS = 20
/** World height that must fit on screen: ground, a low block and a single jump. */
const VIEW_HEIGHT = 240
/** World width that is enough to see ahead; wider screens zoom in instead. */
const VIEW_WIDTH = 560

/**
 * Scale the world up on big screens and down on short ones. Quarter steps keep the
 * 4-unit sprite pixels on whole screen pixels.
 */
export function zoomFor(width: number, height: number): number {
  const fit = Math.min(height / VIEW_HEIGHT, Math.max(1, width / VIEW_WIDTH))
  return Math.max(0.5, Math.min(1.75, Math.floor(fit * 4) / 4))
}

export class PlatformerEngine {
  private readonly root: HTMLElement
  private readonly opts: EngineOptions
  private readonly level: Level = buildLevel()
  private readonly world: World = createWorld(this.level)
  private readonly input: Input = { left: false, right: false, jump: false }
  private readonly audio = new Blipper()

  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private palette: Palette | null = null

  /** Visible size in world units (CSS px divided by the zoom). */
  private width = 0
  private height = 0
  private cssWidth = 0
  private cssHeight = 0
  private camX = 0
  private camY = 0
  private time = 0
  private last = 0
  private raf = 0
  private paused = false
  private moved = false

  private score = 0
  private hi = 0
  private dist = 0

  constructor(root: HTMLElement, opts: EngineOptions) {
    this.root = root
    this.opts = opts
    try {
      this.hi = parseInt(localStorage.getItem(HI_STORAGE_KEY) || '0', 10) || 0
    } catch {
      this.hi = 0 // storage disabled: the high score starts fresh
    }
  }

  start(): void {
    this.canvas = this.root.querySelector<HTMLCanvasElement>('[data-game-canvas]')
    this.ctx = this.canvas?.getContext('2d') ?? null
    this.syncHud()
    if (!this.canvas || !this.ctx) return
    this.palette = readPalette(this.canvas)
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.loop)
  }

  destroy(): void {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.audio.close()
  }

  setHeld(side: 'left' | 'right', held: boolean): void {
    if (this.paused && held) return
    this.input[side] = held
    if (held) this.noteMove()
  }

  jump(): void {
    if (this.paused) return
    this.input.jump = true
    this.noteMove()
  }

  releaseAll(): void {
    this.input.left = false
    this.input.right = false
    this.input.jump = false
  }

  /** Paused while a section card or the reading view covers the game. */
  setPaused(paused: boolean): void {
    this.paused = paused
    if (paused) this.releaseAll()
  }

  warpTo(index: number): void {
    warpToFlag(this.world, this.level, index)
    this.snapCamera()
  }

  award(points: number): void {
    this.score += points
    if (this.score > this.hi) {
      this.hi = this.score
      try {
        localStorage.setItem(HI_STORAGE_KEY, String(this.hi))
      } catch {
        /* private mode / storage disabled — high score just won't persist */
      }
    }
    this.syncHud()
  }

  blip(freq: number): void {
    if (this.opts.isSoundOn()) this.audio.play(freq)
  }

  private noteMove(): void {
    if (this.moved) return
    this.moved = true
    this.opts.onFirstMove()
  }

  private cameraTarget(): number {
    const max = Math.max(0, this.level.width - this.width)
    return Math.max(0, Math.min(max, this.world.x - this.width * 0.4))
  }

  /** Rises with the runner once they climb past the middle of the view. */
  private cameraTargetY(): number {
    return Math.max(0, this.world.y - (this.height - GROUND_OFFSET) * 0.45)
  }

  private snapCamera(): void {
    this.camX = this.cameraTarget()
    this.camY = this.cameraTargetY()
  }

  /** Checked every frame: covers rotation, address-bar changes and un-hiding. */
  private fitCanvas(): boolean {
    const canvas = this.canvas
    const ctx = this.ctx
    if (!canvas || !ctx) return false
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (w < 2 || h < 2) return false
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (w !== this.cssWidth || h !== this.cssHeight || canvas.width !== Math.round(w * dpr)) {
      const zoom = zoomFor(w, h)
      this.cssWidth = w
      this.cssHeight = h
      this.width = w / zoom
      this.height = h / zoom
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0)
      ctx.imageSmoothingEnabled = false
      this.snapCamera()
    }
    return true
  }

  private readonly loop = (t: number): void => {
    this.raf = requestAnimationFrame(this.loop)
    const dt = Math.max(0, Math.min(1 / 30, (t - this.last) / 1000))
    this.last = t
    if (!this.fitCanvas() || !this.ctx || !this.palette) return

    const reduced = this.opts.prefersReducedMotion
    const fromX = this.world.x
    if (!this.paused) {
      if (!reduced) this.time += dt
      for (const event of step(this.world, this.input, this.level, dt, !reduced)) this.handle(event)
    }
    this.dist += Math.abs(this.world.x - fromX) * 0.1

    const ease = reduced ? 1 : Math.min(1, dt * 8)
    this.camX += (this.cameraTarget() - this.camX) * ease
    this.camY += (this.cameraTargetY() - this.camY) * ease

    drawFrame(
      this.ctx,
      this.level,
      this.world,
      {
        width: this.width,
        height: this.height,
        camX: this.camX,
        camY: this.camY,
        time: this.time,
        moving: this.world.x !== fromX,
      },
      this.palette,
    )
    this.syncHud()
  }

  private handle(event: GameEvent): void {
    switch (event.type) {
      case 'jump':
        this.blip(event.air ? 660 : 520)
        break
      case 'spring':
        this.blip(780)
        break
      case 'splash':
        this.blip(200)
        break
      case 'bump':
        this.blip(300)
        break
      case 'coin':
        this.award(COIN_POINTS)
        this.blip(880)
        break
      case 'reveal':
        if (event.first) {
          this.award(FIND_POINTS)
          this.blip(740)
        }
        this.opts.onReveal(event.content)
        break
      case 'flag':
        this.opts.onFlag(event.index)
        break
    }
  }

  private syncHud(): void {
    const set = (selector: string, value: number, pad: number) => {
      const el = this.root.querySelector(selector)
      const text = String(Math.round(value)).padStart(pad, '0')
      if (el && el.textContent !== text) el.textContent = text
    }
    set('[data-hud-score]', this.score, 3)
    set('[data-hud-hi]', this.hi, 3)
    set('[data-hud-dist]', this.dist, 4)
  }
}
