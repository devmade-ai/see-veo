// Requirement: One continuous side-scrolling level in which each CV section is its own
//   stage with its own scenery and mechanic: Cape Town (double-jump coin trail), a career
//   ladder, a spring workshop, a harbour with water and lifts, a library, a night finale.
// Approach: The level is plain data built from cv-data, so adding a job, skill, project
//   or qualification adds its piece without touching game code. One builder per stage.
// Alternatives considered:
//   - A hand-placed tile map: Rejected — it would drift from the CV content.
//   - One layout repeated with new backdrops: Rejected — the owner asked for unique stages.

import { cvData, sections, type SectionId } from '../data/cv-data'

export const BLOCK_SIZE = 32
/** Underside of a low hit-block: clears a walking runner, reachable by a jump. */
export const BLOCK_HEIGHT = 96
/** Underside of a high hit-block: needs a spring, a lift or a double jump. */
export const HIGH_BLOCK_HEIGHT = 220
export const LIFT_SPEED = 1.4

/** What a find tells the visitor. */
export interface Reveal {
  title: string
  detail: string
  url?: string
}

/** World coordinates: x runs right, y is height above the ground. */
export interface Flag {
  id: SectionId
  label: string
  x: number
}
export interface Platform {
  x: number
  y: number
  w: number
  kind: 'plank' | 'ledge' | 'books' | 'lift'
  /** Lifts only: how far above y they rise. */
  travel?: number
  /** Career ledges only: the text on the ledge and what landing there reveals. */
  label?: string
  sub?: string
  reveal?: Reveal
}
export interface Coin {
  x: number
  y: number
}
export interface Block extends Reveal {
  x: number
  y: number
  kind: 'question' | 'crate'
}
export interface Certificate extends Reveal {
  x: number
  y: number
}
export interface Span {
  x: number
  w: number
}
export interface Stage extends Span {
  id: SectionId
}
export interface Level {
  width: number
  startX: number
  stages: Stage[]
  flags: Flag[]
  platforms: Platform[]
  coins: Coin[]
  blocks: Block[]
  certificates: Certificate[]
  springs: Span[]
  water: Span[]
}

/** Each builder places its pieces from `x` and returns where the next stage starts. */
type StageBuilder = (level: Level, x: number) => number

const capeTown: StageBuilder = (level, x) => {
  level.platforms.push({ x: x + 370, y: 72, w: 110, kind: 'plank' })
  for (const dx of [395, 425, 455]) level.coins.push({ x: x + dx, y: 98 })
  // An arc too high for one jump: it teaches the double jump.
  const arc = [180, 205, 215, 205, 180]
  arc.forEach((y, i) => level.coins.push({ x: x + 580 + i * 45, y }))
  return x + 900
}

const careerLadder: StageBuilder = (level, x) => {
  // cv-data lists the newest job first; the climb starts at the oldest.
  const jobs = [...cvData.experience].reverse()
  jobs.forEach((job, i) => {
    const ledge = { x: x + 360 + i * 150, y: 80 * (i + 1), w: 120 }
    level.platforms.push({
      ...ledge,
      kind: 'ledge',
      label: job.company,
      sub: job.period,
      reveal: { title: job.role, detail: `${job.company} · ${job.period}` },
    })
    level.coins.push({ x: ledge.x + ledge.w - 20, y: ledge.y + 26 })
  })
  return x + 360 + jobs.length * 150 + 200
}

const workshop: StageBuilder = (level, x) => {
  cvData.skills.forEach((skill, i) => {
    const left = x + 360 + i * 220
    const high = i % 2 === 1
    level.blocks.push({
      x: left,
      y: high ? HIGH_BLOCK_HEIGHT : BLOCK_HEIGHT,
      kind: 'question',
      title: skill.category,
      detail: skill.skills.join(', '),
    })
    if (high) level.springs.push({ x: left - 6, w: 44 })
  })
  return x + 360 + cvData.skills.length * 220
}

const harbour: StageBuilder = (level, x) => {
  const DOCK = 300
  const WATER = 150
  const perGroup = 3
  const groups = Math.ceil(cvData.projects.length / perGroup)
  const first = x + 210
  cvData.projects.forEach((p, i) => {
    const group = first + Math.floor(i / perGroup) * (DOCK + WATER)
    const slot = i % perGroup
    // Two crates on the dock, the third high above the water over the lift.
    const place =
      slot === 2
        ? { x: group + DOCK + 59, y: HIGH_BLOCK_HEIGHT }
        : { x: group + 90 + slot * 100, y: BLOCK_HEIGHT }
    level.blocks.push({ ...place, kind: 'crate', title: p.name, detail: p.description, url: p.url })
  })
  for (let g = 0; g < groups; g++) {
    const water = first + g * (DOCK + WATER) + DOCK
    level.water.push({ x: water, w: WATER })
    level.platforms.push({ x: water + 40, y: 10, w: 70, travel: 70, kind: 'lift' })
    level.coins.push({ x: water + 75, y: 140 })
  }
  return first + groups * (DOCK + WATER) + 200
}

const library: StageBuilder = (level, x) => {
  const heights = [70, 140, 95, 190, 120]
  cvData.education.forEach((edu, i) => {
    const stack = { x: x + 360 + i * 170, y: heights[i % heights.length], w: 80 }
    level.platforms.push({ ...stack, kind: 'books' })
    level.certificates.push({
      x: stack.x + stack.w / 2,
      y: stack.y + 26,
      title: edu.degree,
      detail: `${edu.institution} · ${edu.period}`,
    })
  })
  return x + 360 + cvData.education.length * 170 + 100
}

const nightFinale: StageBuilder = (level, x) => {
  for (let i = 0; i < 6; i++) level.coins.push({ x: x + 420 + i * 45, y: 30 })
  return x + 820
}

const STAGES: Record<SectionId, { build: StageBuilder; flagAt: number }> = {
  profile: { build: capeTown, flagAt: 260 },
  experience: { build: careerLadder, flagAt: 140 },
  skills: { build: workshop, flagAt: 140 },
  projects: { build: harbour, flagAt: 110 },
  education: { build: library, flagAt: 140 },
  contact: { build: nightFinale, flagAt: 280 },
}

export function buildLevel(): Level {
  const level: Level = {
    width: 0,
    startX: 290,
    stages: [],
    flags: [],
    platforms: [],
    coins: [],
    blocks: [],
    certificates: [],
    springs: [],
    water: [],
  }
  // Lead-in, so the runner does not start underneath the floating touch buttons.
  let cursor = 200
  for (const section of sections) {
    const { build, flagAt } = STAGES[section.id]
    level.flags.push({ id: section.id, label: section.flagLabel, x: cursor + flagAt })
    const end = build(level, cursor)
    level.stages.push({ id: section.id, x: cursor, w: end - cursor })
    cursor = end
  }
  level.width = cursor
  return level
}
