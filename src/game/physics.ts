// Requirement: Run, jump, land on platforms, collect coins, bump blocks, reach flags.
//   No pits, enemies or death, so a visitor can never get stuck before reading the CV.
// Approach: Pure step function over plain data; no DOM, so it is unit-testable.
//   Platforms are one-way (land from above only) and blocks only stop an upward head,
//   which means no side collisions that could trap the runner.
// Alternatives considered:
//   - A physics/game library (Phaser, Kaboom): Rejected — large download for a CV that
//     needs one character and three kinds of collision.

import { BLOCK_SIZE, type Level } from './level'

export const RUNNER_W = 24
export const RUNNER_H = 52
export const RUN_SPEED = 260
export const JUMP_SPEED = 640
export const GRAVITY = 1800
const FLAG_REACH = 14
const COIN_REACH = 8

export interface World {
  x: number
  y: number
  vy: number
  grounded: boolean
  facing: 1 | -1
  /** Flag currently being touched, so a section opens once per arrival. */
  atFlag: number | null
  coins: Set<number>
  blocks: Set<number>
}

export interface Input {
  left: boolean
  right: boolean
  /** A jump press not yet acted on; consumed by the step. */
  jump: boolean
}

export type GameEvent =
  | { type: 'jump' }
  | { type: 'coin' }
  | { type: 'block'; index: number; first: boolean }
  | { type: 'flag'; index: number }

export function createWorld(level: Level): World {
  return {
    x: level.startX,
    y: 0,
    vy: 0,
    grounded: true,
    facing: 1,
    atFlag: null,
    coins: new Set(),
    blocks: new Set(),
  }
}

const overlapsX = (x: number, left: number, width: number) =>
  x + RUNNER_W / 2 > left && x - RUNNER_W / 2 < left + width

export function step(world: World, input: Input, level: Level, dt: number): GameEvent[] {
  const events: GameEvent[] = []

  const dir = Number(input.right) - Number(input.left)
  if (dir !== 0) world.facing = dir > 0 ? 1 : -1
  world.x = Math.max(RUNNER_W, Math.min(level.width - RUNNER_W, world.x + dir * RUN_SPEED * dt))

  if (input.jump && world.grounded) {
    world.vy = JUMP_SPEED
    world.grounded = false
    events.push({ type: 'jump' })
  }
  input.jump = false

  const prevY = world.y
  world.vy -= GRAVITY * dt
  world.y += world.vy * dt
  world.grounded = false

  if (world.vy > 0) {
    level.blocks.forEach((b, index) => {
      const head = world.y + RUNNER_H
      if (world.vy > 0 && overlapsX(world.x, b.x, BLOCK_SIZE) && prevY + RUNNER_H <= b.y && head >= b.y) {
        world.y = b.y - RUNNER_H
        world.vy = 0
        events.push({ type: 'block', index, first: !world.blocks.has(index) })
        world.blocks.add(index)
      }
    })
  } else {
    const surfaces = [
      ...level.platforms,
      ...level.blocks.map((b) => ({ x: b.x, y: b.y + BLOCK_SIZE, w: BLOCK_SIZE })),
      { x: 0, y: 0, w: level.width },
    ]
    for (const s of surfaces) {
      if (overlapsX(world.x, s.x, s.w) && prevY >= s.y && world.y <= s.y) {
        world.y = s.y
        world.vy = 0
        world.grounded = true
        break
      }
    }
  }

  level.coins.forEach((c, index) => {
    if (world.coins.has(index)) return
    const nearX = Math.abs(c.x - world.x) <= RUNNER_W / 2 + COIN_REACH
    const nearY = c.y >= world.y - COIN_REACH && c.y <= world.y + RUNNER_H + COIN_REACH
    if (nearX && nearY) {
      world.coins.add(index)
      events.push({ type: 'coin' })
    }
  })

  // Flags reach the full height of the screen: jumping past one still counts.
  const touching = level.flags.findIndex((f) => Math.abs(f.x - world.x) <= FLAG_REACH)
  if (touching !== -1 && touching !== world.atFlag) events.push({ type: 'flag', index: touching })
  world.atFlag = touching === -1 ? null : touching

  return events
}

/** Put the runner on a flag (level map click) without re-announcing the arrival. */
export function warpToFlag(world: World, level: Level, index: number): void {
  const flag = level.flags[index]
  if (!flag) return
  world.x = flag.x
  world.y = 0
  world.vy = 0
  world.grounded = true
  world.atFlag = index
}
