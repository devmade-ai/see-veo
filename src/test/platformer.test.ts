// Game rules: each stage matches the CV, every find is reachable, and nothing can trap
// the runner. Pure functions, so no canvas is needed.

import { describe, it, expect } from 'vitest'
import { cvData, sections } from '../data/cv-data'
import { BLOCK_SIZE, buildLevel, HIGH_BLOCK_HEIGHT } from '../game/level'
import { zoomFor } from '../game/platformerEngine'
import {
  createWorld,
  overGround,
  platformY,
  step,
  warpToFlag,
  type GameEvent,
  type Input,
  type World,
} from '../game/physics'

const level = buildLevel()
const DT = 1 / 60

interface Plan {
  input?: Partial<Input>
  frames: number
  /** Frame on which to press jump a second time. */
  again?: number
}

function run(world: World, { input, frames, again }: Plan): GameEvent[] {
  const events: GameEvent[] = []
  const held: Input = { left: false, right: false, jump: false, ...input }
  for (let i = 0; i < frames; i++) {
    if (i === again) held.jump = true
    events.push(...step(world, held, level, DT))
  }
  return events
}

const revealed = (events: GameEvent[]) =>
  events.flatMap((e) => (e.type === 'reveal' ? [e.content.title] : []))

function at(x: number, y = 0): World {
  const world = createWorld(level)
  world.x = x
  world.y = y
  return world
}

describe('level', () => {
  it('has a stage and flag per section, and a piece per CV entry', () => {
    expect(level.stages.map((s) => s.id)).toEqual(sections.map((s) => s.id))
    expect(level.flags.map((f) => f.id)).toEqual(sections.map((s) => s.id))
    expect(level.platforms.filter((p) => p.kind === 'ledge')).toHaveLength(cvData.experience.length)
    expect(level.blocks).toHaveLength(cvData.skills.length + cvData.projects.length)
    expect(level.certificates).toHaveLength(cvData.education.length)
    for (const flag of level.flags) expect(overGround(level, flag.x)).toBe(true)
  })

  it('announces every flag once when a runner hops the water to the end', () => {
    const world = createWorld(level)
    const flags: number[] = []
    const held: Input = { left: false, right: true, jump: false }
    for (let i = 0; i < level.width; i++) {
      held.jump = world.grounded && !overGround(level, world.x + 20)
      for (const e of step(world, held, level, DT)) {
        expect(e.type).not.toBe('splash')
        if (e.type === 'flag') flags.push(e.index)
      }
    }
    expect(flags).toEqual(sections.map((_, i) => i))
  })
})

describe('double jump', () => {
  const peak = (again?: number) => {
    const world = createWorld(level)
    let top = 0
    const held: Input = { left: false, right: false, jump: true }
    for (let i = 0; i < 90; i++) {
      if (i === again || i === 40) held.jump = again !== undefined
      step(world, held, level, DT)
      top = Math.max(top, world.y)
    }
    return top
  }

  it('goes higher than a single jump, and only twice until landing', () => {
    expect(peak()).toBeLessThan(120)
    expect(peak(20)).toBeGreaterThan(180)
    // The third press (frame 40) adds nothing.
    expect(peak(20)).toBeLessThan(220)
  })

  it('reaches the high coin trail in Cape Town', () => {
    const top = level.coins.reduce((a, b) => (b.y > a.y && b.x < level.stages[0].w ? b : a))
    const single = run(at(top.x), { input: { jump: true }, frames: 60 })
    expect(single.some((e) => e.type === 'coin')).toBe(false)
    const double = run(at(top.x), { input: { jump: true }, frames: 80, again: 21 })
    expect(double.some((e) => e.type === 'coin')).toBe(true)
  })
})

describe('stage mechanics', () => {
  it('climbs the career ladder from the oldest job to the newest', () => {
    const ledges = level.platforms.filter((p) => p.kind === 'ledge')
    let world = at(ledges[0].x - 20)
    for (const [i, ledge] of ledges.entries()) {
      if (i > 0) world = at(ledges[i - 1].x + ledges[i - 1].w - 10, ledges[i - 1].y)
      const events = run(world, { input: { jump: true, right: true }, frames: 24 })
      events.push(...run(world, { frames: 40 }))
      expect(world.y).toBe(ledge.y)
      expect(revealed(events)).toContain(ledge.reveal!.title)
    }
    expect(ledges.at(-1)!.reveal!.title).toBe(cvData.experience[0].role)
  })

  it('hits every block: low with a jump, high by spring, lift or double jump', () => {
    for (const block of level.blocks) {
      const x = block.x + BLOCK_SIZE / 2
      const world = at(x)
      const sprung = level.springs.some((s) => Math.abs(s.x + s.w / 2 - x) < 1)
      const overWater = !overGround(level, x)
      if (overWater) {
        const lift = level.platforms.find((p) => p.kind === 'lift' && x >= p.x && x <= p.x + p.w)!
        world.y = platformY(lift, 0)
      }
      const jump = !sprung
      const again = block.y === HIGH_BLOCK_HEIGHT && !sprung ? 20 : undefined
      const events = run(world, { input: { jump }, frames: 60, again })
      expect(revealed(events)).toContain(block.title)
    }
  })

  it('collects every certificate from the ground', () => {
    for (const cert of level.certificates) {
      const events = run(at(cert.x), { input: { jump: true }, frames: 90, again: 20 })
      expect(revealed(events)).toContain(cert.title)
    }
  })

  it('puts a runner who falls in the water back on the dock', () => {
    const [water] = level.water
    const world = at(water.x - 20)
    const events = run(world, { input: { right: true }, frames: 30 })
    expect(events.map((e) => e.type)).toContain('splash')
    events.push(...run(world, { frames: 30 }))
    expect(world.y).toBe(0)
    expect(overGround(level, world.x)).toBe(true)
  })

  it('carries the runner on a lift', () => {
    const lift = level.platforms.find((p) => p.kind === 'lift')!
    const world = at(lift.x + lift.w / 2, platformY(lift, 0))
    for (let i = 0; i < 200; i++) {
      step(world, { left: false, right: false, jump: false }, level, DT)
      expect(world.y).toBeCloseTo(platformY(lift, world.time), 5)
    }
  })

  it('does not re-announce a flag after a map jump', () => {
    const world = createWorld(level)
    warpToFlag(world, level, 3)
    expect(run(world, { frames: 5 })).toEqual([])
  })
})

describe('zoomFor', () => {
  it('zooms in on desktops, stays 1:1 on portrait phones, shrinks on short screens', () => {
    expect(zoomFor(1280, 610)).toBe(1.75)
    expect(zoomFor(390, 450)).toBe(1)
    expect(zoomFor(568, 180)).toBe(0.75)
  })
})
