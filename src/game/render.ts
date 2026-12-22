// Draws one frame of the level. Screen y grows downward, world y is height above ground.

import { BLOCK_SIZE, type Level } from './level'
import type { World } from './physics'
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
  const { width, height, camX, time } = frame
  const groundY = height - GROUND_OFFSET
  const sx = (x: number) => Math.round(x - camX)
  const sy = (y: number) => Math.round(groundY - y)
  const visible = (x: number, w = 0) => x + w - camX > -200 && x - camX < width + 200

  ctx.clearRect(0, 0, width, height)
  ctx.textAlign = 'center'

  drawScenery(ctx, level, frame, colors)

  // ground
  ctx.fillStyle = colors.ink
  ctx.fillRect(0, groundY, width, 2)
  ctx.globalAlpha = 0.5
  for (let x = -(Math.round(camX) % 14); x < width; x += 14) {
    const s = ((x + Math.round(camX)) * 37) % 100
    if (s < 40) ctx.fillRect(x, groundY + 6, 2, 2)
    else if (s < 70) ctx.fillRect(x + 5, groundY + 12, 3, 2)
  }
  ctx.globalAlpha = 1

  for (const p of level.platforms) {
    if (!visible(p.x, p.w)) continue
    ctx.fillStyle = colors.paper
    ctx.fillRect(sx(p.x), sy(p.y), p.w, 14)
    ctx.strokeStyle = colors.ink
    ctx.lineWidth = 2
    ctx.strokeRect(sx(p.x) + 1, sy(p.y) + 1, p.w - 2, 12)
  }

  ctx.font = `bold 14px ${colors.font}`
  level.blocks.forEach((b, i) => {
    if (!visible(b.x, BLOCK_SIZE)) return
    const hit = world.blocks.has(i)
    const left = sx(b.x)
    const top = sy(b.y + BLOCK_SIZE)
    ctx.fillStyle = hit ? colors.paper : colors.accent
    ctx.fillRect(left, top, BLOCK_SIZE, BLOCK_SIZE)
    ctx.strokeStyle = colors.ink
    ctx.lineWidth = 2
    ctx.strokeRect(left + 1, top + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2)
    ctx.fillStyle = colors.ink
    if (!hit) ctx.fillText('?', left + BLOCK_SIZE / 2, top + 21)
    else {
      ctx.font = `8px ${colors.font}`
      // Alternate the label height so neighbouring names do not collide.
      ctx.fillText(b.title, left + BLOCK_SIZE / 2, top - (i % 2 === 0 ? 8 : 20), 120)
      ctx.font = `bold 14px ${colors.font}`
    }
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

  ctx.font = `bold 10px ${colors.font}`
  level.flags.forEach((f, i) => {
    if (!visible(f.x)) return
    const x = sx(f.x)
    const wave = Math.sin(time * 5 + i) * 2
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
    ctx.fillText(f.label.toUpperCase(), x, groundY - 118)
  })

  let sprite = sprites.idle
  if (!world.grounded) sprite = sprites.jump
  else if (frame.moving) sprite = Math.floor(time * 12) % 2 === 0 ? sprites.run1 : sprites.run2
  drawSprite(ctx, sprite, sx(world.x), sy(world.y), world.facing, colors)
}

/** Parallax hills and clouds: they scroll slower than the level. */
function drawScenery(
  ctx: CanvasRenderingContext2D,
  level: Level,
  { width, height, camX, time }: Frame,
  colors: Palette,
): void {
  const groundY = height - GROUND_OFFSET
  ctx.fillStyle = colors.ink
  ctx.globalAlpha = 0.08
  for (let i = 0; i * 420 < level.width; i++) {
    const x = i * 420 + 180 - camX * 0.4
    if (x < -200 || x > width + 200) continue
    ctx.beginPath()
    ctx.ellipse(x, groundY, 110 + (i % 3) * 30, 50 + (i % 2) * 26, 0, Math.PI, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 0.14
  for (let i = 0; i * 330 < level.width; i++) {
    const x = ((i * 330 + time * 8) % level.width) - camX * 0.2
    if (x < -40 || x > width + 40) continue
    const y = 14 + (i % 3) * 18
    ctx.fillRect(x + 4, y, 16, 4)
    ctx.fillRect(x, y + 4, 30, 6)
  }
  ctx.globalAlpha = 1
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
