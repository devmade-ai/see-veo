// Requirement: One continuous side-scrolling level with a zone per CV section: a flag
//   that opens the section, platforms with coins, and hit-blocks for skills/projects.
// Approach: The level is plain data built from cv-data, so adding a skill category or
//   project adds its block without touching game code.
// Alternatives considered:
//   - A hand-placed tile map: Rejected — it would drift from the CV content.

import { cvData, sections, type SectionId } from '../data/cv-data'

export const BLOCK_SIZE = 32
/** Underside of a hit-block above the ground: clears a walking runner, reachable by a jump. */
export const BLOCK_HEIGHT = 96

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
}
export interface Coin {
  x: number
  y: number
}
export interface Block {
  x: number
  y: number
  title: string
  detail: string
  url?: string
}
export interface Level {
  width: number
  startX: number
  flags: Flag[]
  platforms: Platform[]
  coins: Coin[]
  blocks: Block[]
}

type BlockContent = Omit<Block, 'x' | 'y'>

function blockContent(id: SectionId): BlockContent[] {
  if (id === 'skills') {
    return cvData.skills.map((c) => ({ title: c.category, detail: c.skills.join(', ') }))
  }
  if (id === 'projects') {
    return cvData.projects.map((p) => ({ title: p.name, detail: p.description, url: p.url }))
  }
  return []
}

export function buildLevel(): Level {
  const level: Level = { width: 0, startX: 290, flags: [], platforms: [], coins: [], blocks: [] }
  // Lead-in, so the runner does not start underneath the floating touch buttons.
  let cursor = 200

  for (const section of sections) {
    const flagX = cursor + 260
    level.flags.push({ id: section.id, label: section.flagLabel, x: flagX })
    cursor = flagX + 130

    const contents = blockContent(section.id)
    if (contents.length > 0) {
      contents.forEach((content, i) => {
        level.blocks.push({ ...content, x: cursor + i * 110, y: BLOCK_HEIGHT })
      })
      cursor += contents.length * 110
    } else {
      // A low step, then a high ledge that is only reachable from the step.
      level.platforms.push({ x: cursor, y: 72, w: 130 }, { x: cursor + 190, y: 146, w: 110 })
      for (const dx of [30, 65, 100]) level.coins.push({ x: cursor + dx, y: 98 })
      for (const dx of [220, 270]) level.coins.push({ x: cursor + dx, y: 172 })
      cursor += 340
    }
  }

  level.width = cursor + 120
  return level
}
