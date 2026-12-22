// The card that opens when the runner reaches a flag.

import { useRef, type ReactNode } from 'react'
import { useModalDialog } from '../hooks/useModalDialog'

interface SectionCardProps {
  title: string
  onClose: () => void
  onReadAll: () => void
  children: ReactNode
}

const BAR_BUTTON =
  'min-h-11 cursor-pointer border border-primary px-4 font-pixel text-[9px] uppercase'

export default function SectionCard({ title, onClose, onReadAll, children }: SectionCardProps) {
  const ref = useRef<HTMLDivElement>(null)
  useModalDialog(ref, onClose)

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[rgba(43,33,24,0.45)] p-[clamp(8px,3vw,32px)]">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-full w-full max-w-[60rem] flex-col border-2 border-primary bg-background shadow-[6px_6px_0_rgba(43,33,24,0.35)] motion-safe:animate-doc-in"
      >
        <div className="flex shrink-0 justify-end gap-2 border-b border-[rgba(43,33,24,0.18)] p-2">
          <button type="button" onClick={onClose} className={`${BAR_BUTTON} bg-primary text-primary-ink`}>
            Keep playing
          </button>
          <button type="button" onClick={onReadAll} className={`${BAR_BUTTON} bg-surface text-text`}>
            Read full CV
          </button>
        </div>
        <div data-doc-stage className="min-h-0 overflow-y-auto p-[clamp(16px,4vw,36px)]">
          {children}
        </div>
      </div>
    </div>
  )
}
