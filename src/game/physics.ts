// Requirement: Run, jump and double jump; platforms, lifts and springs; coins, hit
//   blocks, certificates and career ledges to find; water that only sets the runner back.
//   No enemies, lives or death, so a visitor can never lose progress or game over.
// Approach: Pure step function over plain data; no DOM, so it is unit-testable.
//   Platforms are one-way (land from above only) and blocks only stop an upward head,
//   which means no side collisions that could trap the runner.
// Alternatives considered:
//   - A physics/game library (Phaser, Kaboom): Rejected — large download for a CV that
//     needs one character and a few kinds of collision.

import { BLOCK_SIZE, LIFT_SPEED, type Level, type Platform, type Reveal } from './level'

export const RUNNER_W = 24
export const RUNNER_H = 52
export const RUN_SPEED = 260
export const JUMP_SPEED = 640
export const AIR_JUMP_SPEED = 580
export const SPRING_SPEED = 1000
export const GRAVITY = 1800
/** How deep the runner sinks before being put back on the dock. */
const SPLASH_DEPTH = -30
const FLAG_REACH = 14
const PICKUP_REACH = 8

export interface World {
  x: number
  y: number
  vy: number
  grounded: boolean
  /** Mid-air jumps left; refilled on landing. */
  airJumps: number
  facing: 1 | -1
  /** Drives the lifts. */
  time: number
  /** Flag currently being touched, so a section opens once per arrival. */
  atFlag: number | null
  coins: Set<number>
  blocks: Set<number>
  certificates: Set<number>
  ledges: Set<number>
  /** Platform underfoot, so a career ledge speaks once per landing. */
  on: number | null
}

export interface Input {
  left: boolean
  right: boolean
  /** A jump press not yet acted on; consumed by the step. */
  jump: boolean
}

export type GameEvent =
  | { type: 'jump'; air: boolean }
  | { type: 'spring' }
  | { type: 'splash' }
  | { type: 'coin' }
  | { type: 'bump' }
  | { type: 'reveal'; content: Reveal; first: boolean }
  | { type: 'flag'; index: number }

export function createWorld(level: Level): World {
  return {
    x: level.startX,
    y: 0,
    vy: 0,
    grounded: true,
    airJumps: 1,
    facing: 1,
    time: 0,
    atFlag: null,
    coins: new Set(),
    blocks: new Set(),
    certificates: new Set(),
    ledges: new Set(),
    on: null,
  }
}

/** Current top of a platform; only lifts move. */
export function platformY(p: Platform, time: number): number {
  return p.travel ? p.y + (p.travel * (1 - Math.cos(time * LIFT_SPEED))) / 2 : p.y
}

const overlapsX = (x: number, left: number, width: number) =>
  x + RUNNER_W / 2 > left && x - RUNNER_W / 2 < left + width

/** Solid ground is anywhere the runner is not wholly over water. */
export function overGround(level: Level, x: number): boolean {
  return !level.water.some((w) => x - RUNNER_W / 2 >= w.x && x + RUNNER_W / 2 <= w.x + w.w)
}

/** @param animate false holds the lifts still (reduced motion). */
export function step(
  world: World,
  input: Input,
  level: Level,
  dt: number,
  animate = true,
): GameEvent[] {
  const events: GameEvent[] = []

  const dir = Number(input.right) - Number(input.left)
  if (dir !== 0) world.facing = dir > 0 ? 1 : -1
  world.x = Math.max(RUNNER_W, Math.min(level.width - RUNNER_W, world.x + dir * RUN_SPEED * dt))

  if (input.jump && (world.grounded || world.airJumps > 0)) {
    const air = !world.grounded
    if (air) world.airJumps -= 1
    world.vy = air ? AIR_JUMP_SPEED : JUMP_SPEED
    world.grounded = false
    events.push({ type: 'jump', air })
  }
  input.jump = false

  const prevTime = world.time
  if (animate) world.time += dt
  const prevY = world.y
  const wasGrounded = world.grounded
  world.vy -= GRAVITY * dt
  world.y += world.vy * dt
  world.grounded = false
  let under: number | null = null

  if (world.vy > 0) {
    level.blocks.forEach((b, index) => {
      const head = world.y + RUNNER_H
      if (world.vy > 0 && overlapsX(world.x, b.x, BLOCK_SIZE) && prevY + RUNNER_H <= b.y && head >= b.y) {
        world.y = b.y - RUNNER_H
        world.vy = 0
        const first = !world.blocks.has(index)
        world.blocks.add(index)
        events.push({ type: 'bump' }, { type: 'reveal', content: b, first })
      }
    })
  } else {
    const land = (y: number) => {
      world.y = y
      world.vy = 0
      world.grounded = true
    }
    level.platforms.forEach((p, index) => {
      if (world.grounded || !overlapsX(world.x, p.x, p.w)) return
      // Compare with where the platform was, so a rising lift still catches the runner.
      const top = platformY(p, world.time)
      // A sinking lift can drop faster than one frame of gravity, so a rider stays on.
      const riding = wasGrounded && world.on === index
      if (riding || (prevY >= platformY(p, prevTime) - 0.01 && world.y <= top)) {
        land(top)
        under = index
      }
    })
    for (const b of level.blocks) {
      const top = b.y + BLOCK_SIZE
      if (!world.grounded && overlapsX(world.x, b.x, BLOCK_SIZE) && prevY >= top && world.y <= top) {
        land(top)
      }
    }
    if (!world.grounded && prevY >= 0 && world.y <= 0 && overGround(level, world.x)) land(0)
  }

  if (world.grounded) world.airJumps = 1
  // Walking off an edge still leaves the one mid-air jump.
  else if (wasGrounded) world.airJumps = Math.min(world.airJumps, 1)

  if (under !== null && under !== world.on) {
    const reveal = level.platforms[under].reveal
    if (reveal) {
      const first = !world.ledges.has(under)
      world.ledges.add(under)
      events.push({ type: 'reveal', content: reveal, first })
    }
  }
  world.on = under

  if (world.grounded && world.y === 0 && level.springs.some((s) => Math.abs(s.x + s.w / 2 - world.x) <= s.w / 2)) {
    world.vy = SPRING_SPEED
    world.grounded = false
    world.airJumps = 1
    events.push({ type: 'spring' })
  }

  if (world.y <= SPLASH_DEPTH) {
    const water = level.water.find((w) => overlapsX(world.x, w.x, w.w))
    if (water) {
      // Back to the bank the runner is nearer to.
      world.x = world.x < water.x + water.w / 2 ? water.x - 40 : water.x + water.w + 40
    }
    world.y = 0
    world.vy = 0
    world.grounded = true
    events.push({ type: 'splash' })
  }

  const touches = (x: number, y: number) =>
    Math.abs(x - world.x) <= RUNNER_W / 2 + PICKUP_REACH &&
    y >= world.y - PICKUP_REACH &&
    y <= world.y + RUNNER_H + PICKUP_REACH
  level.coins.forEach((c, index) => {
    if (world.coins.has(index) || !touches(c.x, c.y)) return
    world.coins.add(index)
    events.push({ type: 'coin' })
  })
  level.certificates.forEach((c, index) => {
    if (world.certificates.has(index) || !touches(c.x, c.y)) return
    world.certificates.add(index)
    events.push({ type: 'reveal', content: c, first: true })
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
  world.airJumps = 1
  world.atFlag = index
  world.on = null
}
