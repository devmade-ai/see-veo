// The backdrop of each stage. Only ink, amber and paper, so the one palette holds.
// Backdrops sit at a slight parallax and never affect play.

import type { SectionId } from '../data/cv-data'
import type { Stage } from './level'
import type { Palette } from './render'

export interface Backdrop {
  ctx: CanvasRenderingContext2D
  /** Screen x of the stage's left edge and its width. */
  left: number
  width: number
  groundY: number
  /** Visible height of the canvas. */
  height: number
  time: number
  colors: Palette
}

const ellipse = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) => {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

/** Table Mountain, Lion's Head and clouds. */
function capeTown({ ctx, left, groundY, time, colors }: Backdrop) {
  ctx.fillStyle = colors.ink
  ctx.globalAlpha = 0.1
  ctx.beginPath()
  const shape = [[60, 0], [200, 70], [260, 135], [285, 128], [300, 150], [640, 152], [665, 128], [700, 135], [800, 50], [880, 0]]
  shape.forEach(([x, y]) => ctx.lineTo(left + x, groundY - y))
  ctx.fill()
  ctx.beginPath()
  ;[[20, 0], [110, 105], [135, 118], [150, 100], [230, 0]].forEach(([x, y]) => ctx.lineTo(left + x, groundY - y))
  ctx.fill()
  ctx.globalAlpha = 0.14
  for (let i = 0; i < 4; i++) {
    const x = left + ((i * 240 + time * 8) % 900)
    const y = groundY - 250 + (i % 3) * 16
    ctx.fillRect(x + 4, y, 16, 4)
    ctx.fillRect(x, y + 4, 30, 6)
  }
}

/** An office tower that grows with the climb. */
function careerLadder({ ctx, left, width, groundY, colors }: Backdrop) {
  ctx.globalAlpha = 0.07
  ctx.fillStyle = colors.ink
  for (let i = 0; i < 5; i++) ctx.fillRect(left + 340 + i * 150, groundY - 80 * (i + 1), 130, 80 * (i + 1))
  ctx.globalAlpha = 0.1
  for (let x = 40; x < width; x += 90) ctx.fillRect(left + x, groundY - 46, 40, 46)
}

/** Turning gears and a pipe run. */
function workshop({ ctx, left, width, groundY, time, colors }: Backdrop) {
  ctx.fillStyle = colors.ink
  ctx.globalAlpha = 0.09
  ctx.fillRect(left, groundY - 300, width, 8)
  for (let i = 0; i * 250 < width; i++) {
    const x = left + i * 250 + 120
    const r = i % 2 === 0 ? 46 : 30
    const y = groundY - 150 - (i % 3) * 30
    const turn = time * (i % 2 === 0 ? 0.6 : -0.9)
    ctx.fillRect(x - 3, groundY - 292, 6, groundY - 292 < y ? y - (groundY - 292) : 0)
    for (let t = 0; t < 8; t++) {
      const a = turn + (t * Math.PI) / 4
      ctx.fillRect(x + Math.cos(a) * r - 6, y + Math.sin(a) * r - 6, 12, 12)
    }
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.arc(x, y, r * 0.4, 0, Math.PI * 2, true)
    ctx.fill()
  }
}

/** Cranes and moored boats. */
function harbour({ ctx, left, width, groundY, time, colors }: Backdrop) {
  ctx.fillStyle = colors.ink
  ctx.globalAlpha = 0.09
  for (let x = 150; x < width; x += 620) {
    ctx.fillRect(left + x, groundY - 250, 10, 250)
    ctx.fillRect(left + x - 60, groundY - 250, 210, 8)
    ctx.fillRect(left + x + 130, groundY - 250, 3, 70)
    ctx.fillRect(left + x + 118, groundY - 180, 28, 22)
  }
  for (let x = 420; x < width; x += 540) {
    const bob = Math.sin(time * 1.5 + x) * 3
    ctx.beginPath()
    ;[[0, 36], [120, 36], [98, 6], [20, 6]].forEach(([dx, dy]) => ctx.lineTo(left + x + dx, groundY - dy + bob))
    ctx.fill()
    ctx.fillRect(left + x + 56, groundY - 110 + bob, 4, 76)
    ctx.beginPath()
    ;[[62, 108], [104, 46], [62, 46]].forEach(([dx, dy]) => ctx.lineTo(left + x + dx, groundY - dy + bob))
    ctx.fill()
  }
}

/** Tall bookshelves. */
function library({ ctx, left, width, groundY, colors }: Backdrop) {
  ctx.fillStyle = colors.ink
  for (let x = 30; x + 150 < width; x += 200) {
    ctx.globalAlpha = 0.1
    ctx.fillRect(left + x, groundY - 260, 6, 260)
    ctx.fillRect(left + x + 144, groundY - 260, 6, 260)
    for (let shelf = 0; shelf < 4; shelf++) {
      const y = groundY - 20 - shelf * 64
      ctx.globalAlpha = 0.1
      ctx.fillRect(left + x, y, 150, 5)
      ctx.globalAlpha = 0.07
      for (let b = 0; b < 11; b++) {
        const h = 26 + ((b * 7 + shelf * 5 + x) % 22)
        ctx.fillRect(left + x + 12 + b * 12, y - h, 9, h)
      }
    }
  }
}

/** Dark sky, stars, lit windows and fireworks. */
function night({ ctx, left, width, groundY, height, time, colors }: Backdrop) {
  const sky = ctx.createLinearGradient(left - 160, 0, left + 60, 0)
  sky.addColorStop(0, 'transparent')
  sky.addColorStop(1, colors.ink)
  ctx.fillStyle = sky
  // Runs past the stage, so wide screens stay dark to the right edge.
  ctx.fillRect(left - 160, groundY - height, width + 2000, height)
  ctx.fillStyle = colors.paper
  for (let i = 0; i < 40; i++) {
    ctx.globalAlpha = 0.35 + (i % 3) * 0.2
    ctx.fillRect(left + 40 + ((i * 97) % width), groundY - 140 - ((i * 53) % 200), 2, 2)
  }
  for (let i = 0; i < 6; i++) {
    const x = left + 80 + i * 130
    const h = 60 + ((i * 37) % 70)
    ctx.globalAlpha = 0.16
    ctx.fillRect(x, groundY - h, 70, h)
    ctx.globalAlpha = 0.85
    ctx.fillStyle = colors.accent
    for (let y = 14; y < h - 10; y += 22) ctx.fillRect(x + 12 + ((y + i) % 2) * 30, groundY - y - 8, 9, 9)
    ctx.fillStyle = colors.paper
  }
  // Fireworks loop only while time advances (never under reduced motion).
  if (time === 0) return
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.6 + i * 0.37) % 1
    const x = left + 160 + i * 220
    const y = groundY - 230 + (i % 2) * 40
    ctx.globalAlpha = 1 - phase
    ctx.fillStyle = i === 1 ? colors.paper : colors.accent
    for (let s = 0; s < 12; s++) {
      const a = (s * Math.PI) / 6
      const r = phase * 70
      ellipse(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r + phase * phase * 20, 2.5, 2.5)
    }
  }
}

const BACKDROPS: Record<SectionId, (b: Backdrop) => void> = {
  profile: capeTown,
  experience: careerLadder,
  skills: workshop,
  projects: harbour,
  education: library,
  contact: night,
}

export function drawBackdrop(stage: Stage, backdrop: Backdrop): void {
  const { ctx, left, width, groundY, height } = backdrop
  ctx.save()
  // Keep cranes and shelves out of the neighbouring stage. The night sky runs on.
  if (stage.id !== 'contact') {
    ctx.beginPath()
    ctx.rect(left, groundY - height - 100, width, height + 100)
    ctx.clip()
  }
  BACKDROPS[stage.id](backdrop)
  backdrop.ctx.restore()
}
