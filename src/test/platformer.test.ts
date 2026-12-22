// Game rules: the level matches the CV, every flag and block is reachable, and
// nothing can trap the runner. Pure functions, so no canvas is needed.

import { describe, it, expect } from 'vitest'
import { cvData, sections } from '../data/cv-data'
import { BLOCK_SIZE, buildLevel } from '../game/level'
import { zoomFor } from '../game/platformerEngine'
import { createWorld, step, warpToFlag, type GameEvent, type Input, type World } from '../game/physics'

const level = buildLevel()
const DT = 1 / 60

function run(world: World, input: Partial<Input>, frames: number): GameEvent[] {
  const events: GameEvent[] = []
  const held: Input = { left: false, right: false, jump: false, ...input }
  for (let i = 0; i < frames; i++) events.push(...step(world, held, level, DT))
  return events
}

describe('level', () => {
  it('has a flag per section and a block per skill category and project', () => {
    expect(level.flags.map((f) => f.id)).toEqual(sections.map((s) => s.id))
    expect(level.blocks).toHaveLength(cvData.skills.length + cvData.projects.length)
  })

  it('announces every flag once when running straight to the end', () => {
    const world = createWorld(level)
    const events = run(world, { right: true }, Math.ceil(level.width / 4))
    const flags = events.flatMap((e) => (e.type === 'flag' ? [e.index] : []))
    expect(flags).toEqual(sections.map((_, i) => i))
    expect(world.y).toBe(0)
  })

  it('lets a jump from the ground hit every block', () => {
    level.blocks.forEach((block, index) => {
      const world = createWorld(level)
      world.x = block.x + BLOCK_SIZE / 2
      const events = run(world, { jump: true }, 60)
      expect(events).toContainEqual({ type: 'block', index, first: true })
      expect(world.y).toBe(0)
    })
  })

  it('reaches the high ledge from the low step, collecting its coins', () => {
    const [low, high] = level.platforms
    const world = createWorld(level)
    world.x = low.x + low.w - 10
    run(world, { jump: true }, 60)
    expect(world.y).toBe(low.y)
    const events = run(world, { jump: true, right: true }, 24)
    events.push(...run(world, {}, 60))
    expect(world.y).toBe(high.y)
    expect(events).toContainEqual({ type: 'coin' })
  })

  it('does not re-announce a flag after a map jump', () => {
    const world = createWorld(level)
    warpToFlag(world, level, 3)
    expect(run(world, {}, 5)).toEqual([])
  })
})

describe('zoomFor', () => {
  it('zooms in on desktops, stays 1:1 on portrait phones, shrinks on short screens', () => {
    expect(zoomFor(1280, 610)).toBe(1.75)
    expect(zoomFor(390, 450)).toBe(1)
    expect(zoomFor(568, 180)).toBe(0.75)
  })
})
