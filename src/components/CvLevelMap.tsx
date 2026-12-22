// The level map: one button per CV section. Picking one jumps the runner there and
// opens the card, so nobody has to play to reach a section.

import type { SectionId, SectionMeta } from '../data/cv-data'

interface CvLevelMapProps {
  sections: SectionMeta[]
  activeIndex: number | null
  isVisited: (id: SectionId) => boolean
  onSelect: (index: number) => void
}

export default function CvLevelMap({ sections, activeIndex, isVisited, onSelect }: CvLevelMapProps) {
  return (
    <nav
      aria-label="CV sections"
      className="relative z-10 flex shrink-0 border-b border-[rgba(43,33,24,0.18)] bg-surface"
    >
      {sections.map((section, index) => (
        <button
          key={section.id}
          type="button"
          onClick={() => onSelect(index)}
          aria-label={section.flagLabel}
          aria-current={index === activeIndex ? 'true' : undefined}
          className="flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-0 bg-transparent px-0.5 font-pixel text-[8px] uppercase text-text-muted hover:text-text aria-[current]:text-heading max-[360px]:tracking-[-0.06em]"
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full border border-primary ${
              isVisited(section.id) ? 'bg-primary' : 'bg-accent'
            }`}
          />
          {section.flagLabel}
        </button>
      ))}
    </nav>
  )
}
