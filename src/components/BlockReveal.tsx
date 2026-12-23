// What a find holds: a skill, project, job or qualification. Does not pause the game.

import type { Reveal } from '../game/level'

interface BlockRevealProps {
  block: Reveal | null
  onClose: () => void
}

export default function BlockReveal({ block, onClose }: BlockRevealProps) {
  return (
    // Always mounted so screen readers announce each new reveal.
    <div role="status" className="absolute inset-x-3 top-3 z-10 mx-auto max-w-[30rem]">
      {block && (
        <div className="border-2 border-primary bg-surface p-3 shadow-[4px_4px_0_rgba(43,33,24,0.2)]">
          <div className="flex items-start justify-between gap-3">
            <strong className="font-serif text-[1.05rem] text-heading">{block.title}</strong>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-3 -mt-3 h-11 w-11 shrink-0 cursor-pointer border-0 bg-transparent font-mono text-[16px] text-text-muted hover:text-text"
            >
              &times;
            </button>
          </div>
          <p className="m-0 max-h-[30svh] overflow-y-auto text-[0.9rem] leading-[1.6] text-text">
            {block.detail}
          </p>
          {block.url && (
            <a
              href={block.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-mono text-[11px] tracking-[0.08em] text-link hover:text-accent"
            >
              VISIT &rarr;
            </a>
          )}
        </div>
      )}
    </div>
  )
}
