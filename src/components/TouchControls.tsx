// On-screen run and jump buttons, shown on touch screens only. On short (landscape)
// screens they float over the game's corners to leave the height to the level.

import type { PointerEvent } from 'react'

interface TouchControlsProps {
  onHold: (side: 'left' | 'right', held: boolean) => void
  onJump: () => void
}

const BUTTON =
  'pointer-events-auto flex h-14 w-20 touch-none select-none items-center justify-center border-2 border-primary bg-surface font-pixel text-[14px] text-text shadow-[3px_3px_0_rgba(43,33,24,0.3)] active:translate-x-px active:translate-y-px active:bg-accent [-webkit-touch-callout:none]'

export default function TouchControls({ onHold, onJump }: TouchControlsProps) {
  const hold = (side: 'left' | 'right') => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      // Capture keeps the release coming here even if the thumb slides off.
      e.currentTarget.setPointerCapture?.(e.pointerId)
      onHold(side, true)
    },
    onPointerUp: () => onHold(side, false),
    onPointerCancel: () => onHold(side, false),
    onLostPointerCapture: () => onHold(side, false),
  })

  return (
    <div className="hidden shrink-0 items-center justify-between gap-3 bg-game-sky-bottom px-4 py-2 pointer-coarse:flex [@media(max-height:500px)]:pointer-events-none [@media(max-height:500px)]:absolute [@media(max-height:500px)]:inset-x-0 [@media(max-height:500px)]:bottom-0 [@media(max-height:500px)]:bg-transparent">
      <div className="flex gap-3">
        <button type="button" aria-label="Run left" className={BUTTON} {...hold('left')}>
          &larr;
        </button>
        <button type="button" aria-label="Run right" className={BUTTON} {...hold('right')}>
          &rarr;
        </button>
      </div>
      <button type="button" aria-label="Jump" className={BUTTON} onPointerDown={onJump}>
        JUMP
      </button>
    </div>
  )
}
