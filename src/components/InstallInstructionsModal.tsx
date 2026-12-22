// Requirement: Accessible modal for PWA install instructions on unsupported browsers
// Approach: role="dialog" + aria-modal; Escape, focus trap and focus restore come from
//   useModalDialog.

import { useRef } from 'react'
import { useModalDialog } from '../hooks/useModalDialog'

interface InstallInstructionsModalProps {
  browser: string
  steps: string[]
  note?: string
  onClose: () => void
}

export default function InstallInstructionsModal({
  browser,
  steps,
  note,
  onClose,
}: InstallInstructionsModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)

  useModalDialog(dialogRef, onClose)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 no-print"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-modal-title"
        className="mx-4 flex max-h-[85vh] w-full max-w-md flex-col border-2 border-primary bg-surface p-6 shadow-[8px_8px_0_rgba(43,33,24,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="install-modal-title" className="shrink-0 font-serif text-lg font-bold text-heading">
          Install on {browser}
        </h2>

        {/* Requirement: Modal content must scroll on small viewports without pushing close button off-screen
             Approach: Scrollable content area with fixed header/button, max-h-[85vh] on dialog
             Alternatives considered:
               - No scroll constraint: Rejected — long step lists push close button off-screen on phones */}
        <div className="flex-1 overflow-y-auto">
          {steps.length > 0 ? (
            <ol className="mt-4 space-y-2">
              {steps.map((step, i) => (
                <li key={step} className="flex gap-2 text-sm text-text-muted">
                  <span className="font-medium text-primary">{i + 1}.</span>
                  {step}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-text-muted italic">
              This browser doesn't support automatic installation. Try using Chrome, Edge, or Brave instead.
            </p>
          )}

          {note && (
            <p className="mt-4 text-sm text-text-muted italic">{note}</p>
          )}

          <div className="mt-5 space-y-2">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wide">
              Benefits
            </p>
            <ul className="space-y-1 text-sm text-text-muted">
              <li>Works offline</li>
              <li>Quick access from home screen</li>
              <li>Full-screen experience</li>
            </ul>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center border border-primary bg-primary px-4 py-2 font-mono text-[12px] uppercase tracking-[0.06em] text-primary-ink transition-colors hover:bg-primary-light"
        >
          Close
        </button>
      </div>
    </div>
  )
}
