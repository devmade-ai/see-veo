// Draws one frame of the level. Screen y grows downward, world y is height above ground.

import { BLOCK_SIZE, type Block, type Level, type Platform } from './level'
import { platformY, type World } from './physics'
import { drawBackdrop } from './scenery'
import { SPRITE_PIXEL, sprites, type Sprite } from './sprites'

/** Ground line distance from the bottom of the canvas. */
export const GROUND_OFFSET = 36

export interface Palette {
  ink: string
  accent: string
  paper: string
  font: string
}

/** Read the theme tokens from index.css so the canvas follows the single palette. */
export function readPalette(el: Element): Palette {
  const css = getComputedStyle(el)
  const token = (name: string) => css.getPropertyValue(name).trim()
  return {
    ink: token('--color-text'),
    accent: token('--color-accent'),
    paper: token('--color-surface'),
    font: token('--font-pixel'),
  }
}

export interface Frame {
  width: number
  height: number
  camX: number
  /** How far the view has risen above the ground. */
  camY: number
  /** Seconds since start; held at 0 under reduced motion so nothing loops. */
  time: number
  moving: boolean
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  level: Level,
  world: World,
  frame: Frame,
  colors: Palette,
): void {
  const { width, height, camX, camY, time } = frame
  const groundY = Math.round(height - GROUND_OFFSET + camY)
  const sx = (x: number) => Math.round(x - camX)
  const sy = (y: number) => Math.round(groundY - y)
  const visible = (x: number, w = 0) => x + w - camX > -200 && x - camX < width + 200

  ctx.clearRect(0, 0, width, height)
  ctx.textAlign = 'center'

  for (const stage of level.stages) {
    // Parallax: the backdrop drifts a little slower than the level.
    const left = stage.x - camX + (camX + width / 2 - (stage.x + stage.w / 2)) * 0.12
    if (left > width + 200 || left + stage.w < -200) continue
    drawBackdrop(stage, { ctx, left, width: stage.w, groundY, height: height + camY, time, colors })
  }

  drawGround(ctx, level, frame, groundY, colors)
  for (const p of level.platforms) {
    if (visible(p.x, p.w)) drawPlatform(ctx, p, sx(p.x), sy(platformY(p, world.time)), colors)
  }
  for (const s of level.springs) {
    if (!visible(s.x, s.w)) continue
    ctx.fillStyle = colors.ink
    for (let y = 2; y < 12; y += 4) ctx.fillRect(sx(s.x) + 10, groundY - y, s.w - 20, 2)
    ctx.fillStyle = colors.accent
    ctx.fillRect(sx(s.x), groundY - 16, s.w, 5)
  }
  level.blocks.forEach((b, i) => {
    if (visible(b.x, BLOCK_SIZE)) drawBlock(ctx, b, sx(b.x), sy(b.y + BLOCK_SIZE), world.blocks.has(i), i, colors)
  })

  level.coins.forEach((c, i) => {
    if (world.coins.has(i) || !visible(c.x)) return
    const squash = Math.abs(Math.cos(time * 3 + i))
    ctx.fillStyle = colors.accent
    ctx.strokeStyle = colors.ink
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(sx(c.x), sy(c.y), 2 + 4 * squash, 6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  })

  level.certificates.forEach((c, i) => {
    if (world.certificates.has(i) || !visible(c.x)) return
    const x = sx(c.x)
    const y = sy(c.y) + Math.round(Math.sin(time * 3 + i) * 2)
    ctx.fillStyle = colors.paper
    ctx.fillRect(x - 12, y - 9, 24, 18)
    ctx.strokeStyle = colors.ink
    ctx.lineWidth = 2
    ctx.strokeRect(x - 12, y - 9, 24, 18)
    ctx.fillStyle = colors.ink
    ctx.fillRect(x - 7, y - 4, 14, 2)
    ctx.fillStyle = colors.accent
    ctx.fillRect(x + 2, y + 1, 7, 7)
  })

  const nightFrom = level.stages.find((s) => s.id === 'contact')?.x ?? level.width
  level.flags.forEach((f, i) => {
    if (!visible(f.x)) return
    const x = sx(f.x)
    if (f.id === 'contact') drawMailbox(ctx, f.label, x, groundY, colors)
    else drawFlag(ctx, f.label, x, groundY, Math.sin(time * 5 + i) * 2, colors)
  })

  let sprite = sprites.idle
  if (!world.grounded) sprite = sprites.jump
  else if (frame.moving) sprite = Math.floor(time * 12) % 2 === 0 ? sprites.run1 : sprites.run2
  // Swap ink and paper after dark, or the runner disappears into the sky.
  const runner = world.x > nightFrom - 80 ? { ...colors, ink: colors.paper, paper: colors.ink } : colors
  drawSprite(ctx, sprite, sx(world.x), sy(world.y), world.facing, runner)
}

/** The ground, broken by water with a rippled surface. */
function drawGround(
  ctx: CanvasRenderingContext2D,
  level: Level,
  { width, height, camX, time }: Frame,
  groundY: number,
  colors: Palette,
): void {
  ctx.fillStyle = colors.ink
  ctx.fillRect(0, groundY, width, 2)
  ctx.globalAlpha = 0.5
  for (let x = -(Math.round(camX) % 14); x < width; x += 14) {
    const s = ((x + Math.round(camX)) * 37) % 100
    if (s < 40) ctx.fillRect(x, groundY + 6, 2, 2)
    else if (s < 70) ctx.fillRect(x + 5, groundY + 12, 3, 2)
  }
  ctx.globalAlpha = 1
  for (const w of level.water) {
    const x = Math.round(w.x - camX)
    if (x > width || x + w.w < 0) continue
    ctx.clearRect(x, groundY, w.w, height)
    ctx.fillStyle = colors.ink
    ctx.globalAlpha = 0.18
    ctx.fillRect(x, groundY + 6, w.w, height)
    ctx.globalAlpha = 1
    ctx.fillRect(x - 2, groundY, 2, 30)
    ctx.fillRect(x + w.w, groundY, 2, 30)
    for (let i = 8; i < w.w - 12; i += 22) {
      ctx.fillRect(x + i + Math.round(Math.sin(time * 2 + i) * 4), groundY + 10 + (i % 3) * 7, 12, 2)
    }
  }
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  x: number,
  y: number,
  colors: Palette,
): void {
  ctx.strokeStyle = colors.ink
  ctx.lineWidth = 2
  const box = (bx: number, by: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill
    ctx.fillRect(bx, by, w, h)
    ctx.strokeRect(bx + 1, by + 1, w - 2, h - 2)
  }
  if (p.kind === 'books') {
    // Three books, slightly out of line.
    ;[0, 6, -4].forEach((shift, i) =>
      box(x + shift, y + i * 11, p.w, 12, i === 1 ? colors.accent : colors.paper),
    )
    return
  }
  if (p.kind === 'lift') {
    ctx.fillStyle = colors.ink
    ctx.fillRect(x + p.w / 2 - 1, y, 2, 200)
    box(x, y, p.w, 12, colors.accent)
    return
  }
  box(x, y, p.w, p.kind === 'ledge' ? 30 : 14, colors.paper)
  if (p.label) {
    ctx.fillStyle = colors.ink
    ctx.font = `bold 8px ${colors.font}`
    ctx.fillText(p.label, x + p.w / 2, y + 13, p.w - 8)
    ctx.font = `8px ${colors.font}`
    ctx.fillText(p.sub ?? '', x + p.w / 2, y + 24, p.w - 8)
  }
}

function drawBlock(
  ctx: CanvasRenderingContext2D,
  block: Block,
  left: number,
  top: number,
  hit: boolean,
  index: number,
  colors: Palette,
): void {
  const size = BLOCK_SIZE
  ctx.fillStyle = hit ? colors.paper : colors.accent
  ctx.fillRect(left, top, size, size)
  ctx.strokeStyle = colors.ink
  ctx.lineWidth = 2
  ctx.strokeRect(left + 1, top + 1, size - 2, size - 2)
  if (block.kind === 'crate') {
    ctx.beginPath()
    ctx.moveTo(left + 2, top + 2)
    ctx.lineTo(left + size - 2, top + size - 2)
    if (!hit) {
      ctx.moveTo(left + size - 2, top + 2)
      ctx.lineTo(left + 2, top + size - 2)
    }
    ctx.stroke()
  }
  ctx.fillStyle = colors.ink
  if (hit) {
    ctx.font = `8px ${colors.font}`
    // Alternate the label height so neighbouring names do not collide.
    ctx.fillText(block.title, left + size / 2, top - (index % 2 === 0 ? 8 : 20), 110)
  } else if (block.kind === 'question') {
    ctx.font = `bold 14px ${colors.font}`
    ctx.fillText('?', left + size / 2, top + 21)
  }
}

function drawFlag(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  groundY: number,
  wave: number,
  colors: Palette,
): void {
  ctx.fillStyle = colors.ink
  ctx.fillRect(x - 1, groundY - 110, 3, 110)
  ctx.fillStyle = colors.accent
  ctx.beginPath()
  ctx.moveTo(x + 2, groundY - 110)
  ctx.lineTo(x + 34, groundY - 108 + wave)
  ctx.lineTo(x + 24, groundY - 99)
  ctx.lineTo(x + 34, groundY - 90 + wave)
  ctx.lineTo(x + 2, groundY - 90)
  ctx.fill()
  ctx.fillStyle = colors.ink
  ctx.font = `bold 10px ${colors.font}`
  ctx.fillText(label.toUpperCase(), x, groundY - 118)
}

/** The last "flag": a mailbox under the night sky. */
function drawMailbox(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  groundY: number,
  colors: Palette,
): void {
  ctx.fillStyle = colors.paper
  ctx.fillRect(x - 3, groundY - 46, 6, 46)
  ctx.fillRect(x - 24, groundY - 78, 48, 32)
  ctx.beginPath()
  ctx.arc(x, groundY - 78, 24, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = colors.ink
  ctx.fillRect(x - 14, groundY - 74, 28, 4)
  ctx.fillStyle = colors.accent
  ctx.fillRect(x + 24, groundY - 100, 4, 36)
  ctx.fillRect(x + 28, groundY - 100, 14, 10)
  ctx.fillStyle = colors.paper
  ctx.font = `bold 10px ${colors.font}`
  ctx.fillText(label.toUpperCase(), x, groundY - 112)
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  cx: number,
  feetY: number,
  facing: number,
  colors: Palette,
): void {
  const px = SPRITE_PIXEL
  const width = sprite[0].length
  ctx.save()
  ctx.translate(cx, feetY - sprite.length * px)
  ctx.scale(facing, 1)
  sprite.forEach((line, r) => {
    for (let c = 0; c < width; c++) {
      const ch = line[c]
      if (ch === '.') continue
      ctx.fillStyle = ch === 'W' ? colors.paper : ch === 'A' ? colors.accent : colors.ink
      // Slight overlap hides hairline seams when the zoom lands between screen pixels.
      ctx.fillRect((c - width / 2) * px, r * px, px + 0.3, px + 0.3)
    }
  })
  ctx.restore()
}
