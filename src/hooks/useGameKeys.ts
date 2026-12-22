// Requirement: Keyboard play (arrows / A D to run, Space / ↑ / W to jump) that never
//   takes keystrokes away from the page's own controls. A visitor's contact-form message
//   once arrived with every space missing because a window listener claimed Space.
// Approach: Ignore events from form fields, leave Space to focused buttons, and attach
//   nothing at all while a card or the reading view is showing.
// Alternatives considered:
//   - stopPropagation on each field: Rejected — every new input must remember to opt out.

import { useEffect, type RefObject } from 'react'
import type { PlatformerEngine } from '../game/platformerEngine'

/** True for anything the visitor types or edits into — the keys belong to it, not the game. */
function isFormFieldTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT'
}

/** True when Space would activate the focused control. */
function isSpaceActivatedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.closest('a, button, summary, [role="button"]') !== null
}

const side = (code: string) =>
  code === 'ArrowLeft' || code === 'KeyA'
    ? 'left'
    : code === 'ArrowRight' || code === 'KeyD'
      ? 'right'
      : null

export function useGameKeys(engineRef: RefObject<PlatformerEngine | null>, active: boolean) {
  useEffect(() => {
    if (!active) return
    const engine = () => engineRef.current
    const onDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      if (isFormFieldTarget(e.target)) return
      const code = e.code || e.key
      const dir = side(code)
      if (dir) {
        engine()?.setHeld(dir, true)
      } else if (code === 'Space' || e.key === ' ') {
        if (isSpaceActivatedTarget(e.target)) return
        if (!e.repeat) engine()?.jump()
      } else if (code === 'ArrowUp' || code === 'KeyW') {
        if (!e.repeat) engine()?.jump()
      } else {
        return
      }
      e.preventDefault()
    }
    // Releases are never filtered, or a key let go over a control would stick.
    const onUp = (e: KeyboardEvent) => {
      const dir = side(e.code || e.key)
      if (dir) engine()?.setHeld(dir, false)
    }
    const onBlur = () => engine()?.releaseAll()
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [engineRef, active])
}
