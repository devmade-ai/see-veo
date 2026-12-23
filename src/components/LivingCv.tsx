// Requirement: The CV is a full side-scrolling platformer: run and jump through one
//   level, reach a flag to open that section as a card, explore themed stages to find jobs, skills,
//   projects. A "Read CV" button is always there for visitors who do not want to play.
// Approach: React owns what is on screen (open card, reading view, visited flags); the
//   PlatformerEngine owns the frame loop and is driven imperatively.
// Alternatives considered:
//   - Separate level per section: Rejected — the owner chose one continuous level.
//   - Game-only CV: Rejected — a recruiter in a hurry must be able to just read.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cvData, sections, type SectionId } from '../data/cv-data'
import type { Reveal } from '../game/level'
import { PlatformerEngine } from '../game/platformerEngine'
import { useGameKeys } from '../hooks/useGameKeys'
import BlockReveal from './BlockReveal'
import CvHeader from './CvHeader'
import CvLevelMap from './CvLevelMap'
import CvPrintDoc from './CvPrintDoc'
import CvSectionContent, { type AppActions } from './CvSectionContent'
import SectionCard from './SectionCard'
import TouchControls from './TouchControls'

export default function LivingCv(actions: AppActions) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [reading, setReading] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [visited, setVisited] = useState<Set<SectionId>>(() => new Set())
  const [block, setBlock] = useState<Reveal | null>(null)
  const [showHint, setShowHint] = useState(true)

  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<PlatformerEngine | null>(null)
  const visitedRef = useRef(new Set<SectionId>())
  const soundOnRef = useRef(soundOn)

  const prefersReducedMotion = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const openSection = useCallback((index: number) => {
    const target = sections[index]
    if (!target) return
    setOpenIndex(index)
    setBlock(null)
    setShowHint(false)
    if (visitedRef.current.has(target.id)) return
    visitedRef.current.add(target.id)
    setVisited(new Set(visitedRef.current))
    engineRef.current?.award(target.coinValue)
  }, [])

  const selectFromMap = useCallback(
    (index: number) => {
      setReading(false)
      engineRef.current?.warpTo(index)
      engineRef.current?.blip(660)
      openSection(index)
    },
    [openSection],
  )

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const engine = new PlatformerEngine(root, {
      isSoundOn: () => soundOnRef.current,
      prefersReducedMotion,
      onFlag: openSection,
      onReveal: setBlock,
      onFirstMove: () => setShowHint(false),
    })
    engineRef.current = engine
    engine.start()
    return () => {
      engine.destroy()
      engineRef.current = null
    }
  }, [prefersReducedMotion, openSection])

  const playing = openIndex === null && !reading
  useEffect(() => {
    engineRef.current?.setPaused(!playing)
  }, [playing])
  useGameKeys(engineRef, playing)

  // Hand focus back to the game, so Space jumps instead of pressing the last button.
  const closeCard = useCallback(() => {
    setOpenIndex(null)
    requestAnimationFrame(() => stageRef.current?.focus())
  }, [])

  const readAll = useCallback(() => {
    setOpenIndex(null)
    setReading(true)
  }, [])

  const toggleSound = useCallback(() => {
    soundOnRef.current = !soundOnRef.current // before the blip, so it respects the new value
    setSoundOn(soundOnRef.current)
    engineRef.current?.blip(560)
  }, [])

  const openId = openIndex === null ? null : sections[openIndex].id

  return (
    <>
      <div
        ref={rootRef}
        data-cv-root
        className="relative flex h-svh min-h-svh flex-col overflow-hidden bg-background font-serif text-text print:hidden"
      >
        {/* CRT scanline / paper texture overlay */}
        <div className="pointer-events-none absolute inset-0 z-40 opacity-60 [background:repeating-linear-gradient(0deg,rgba(43,33,24,0.045)_0_1px,transparent_1px_3px)] [mix-blend-mode:multiply]" />

        {/* Top/bottom bands hold env(safe-area-inset-*) once — see index.css. */}
        <div data-safe-area-top="" aria-hidden className="pointer-events-none relative z-20 shrink-0" />

        <CvHeader
          name={cvData.personal.name}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onPrint={() => window.print()}
          reading={reading}
          onToggleReading={() => (reading ? setReading(false) : readAll())}
        />

        {!reading && (
          <CvLevelMap
            sections={sections}
            activeIndex={openIndex}
            isVisited={(id) => visited.has(id)}
            onSelect={selectFromMap}
          />
        )}

        {reading && (
          <main data-doc-stage className="relative z-10 min-h-0 flex-1 overflow-y-auto px-[clamp(16px,5vw,40px)] py-8">
            <div className="mx-auto flex max-w-[56rem] flex-col gap-12">
              {sections.map((s) => (
                <CvSectionContent key={s.id} id={s.id} reading {...actions} />
              ))}
            </div>
          </main>
        )}

        {/* The game stays mounted while reading, so progress is kept. */}
        <div className={reading ? 'hidden' : 'relative flex min-h-0 flex-1 flex-col'}>
          <div
            ref={stageRef}
            data-game-stage
            tabIndex={-1}
            aria-label="Platform game. Use the section buttons above to open any part of the CV."
            role="application"
            className="relative min-h-0 flex-1 bg-[linear-gradient(180deg,var(--color-game-sky-top),var(--color-game-sky-bottom))] outline-none"
          >
            <canvas
              data-game-canvas
              aria-hidden="true"
              className="absolute inset-0 block h-full w-full [image-rendering:pixelated]"
            />
            <BlockReveal block={block} onClose={() => setBlock(null)} />
            {showHint && (
              <div className="pointer-events-none absolute inset-x-3 top-3 mx-auto max-w-[30rem] text-center">
                <h1 className="m-0 [@media(max-height:500px)]:sr-only font-serif text-[clamp(2rem,7vw,3.2rem)] font-bold leading-tight text-heading">
                  {cvData.personal.name}
                </h1>
                <p className="m-0 italic text-text-muted [@media(max-height:500px)]:hidden">{cvData.personal.title}</p>
                <p className="mt-3 [@media(max-height:500px)]:mt-0 font-pixel text-[10px] leading-[1.9] text-text">
                  Run to a flag to open it. Jump twice to go higher.
                  <span className="block pointer-coarse:hidden">
                    &larr; &rarr; to run, Space to jump
                  </span>
                </p>
              </div>
            )}
          </div>
          <TouchControls
            onHold={(side, held) => engineRef.current?.setHeld(side, held)}
            onJump={() => engineRef.current?.jump()}
          />
        </div>

        <div data-safe-area-bottom="" aria-hidden className="pointer-events-none relative z-20 shrink-0" />

        {openId && (
          <SectionCard
            title={sections[openIndex!].flagLabel}
            onClose={closeCard}
            onReadAll={readAll}
          >
            <CvSectionContent id={openId} {...actions} />
          </SectionCard>
        )}
      </div>

      {/* Clean printed document — hidden on screen, shown by the print stylesheet. */}
      <CvPrintDoc />
    </>
  )
}
