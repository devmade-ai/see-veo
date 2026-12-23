# see-veo

**Jaco Theron's Living CV** — a personal résumé as an ink-on-paper side-scrolling
platformer, with a plain reading page for anyone in a hurry. Built as an installable
Progressive Web App with React, TypeScript, Vite, and Tailwind CSS.

## The experience

- **One level, six stages** — reach a stage's flag to open that section as a card.
  - **Profile:** Cape Town skyline and a high coin trail.
  - **Work:** a career ladder, one ledge per job, oldest at the bottom.
  - **Skills:** a workshop with springs and `?` blocks.
  - **Projects:** a harbour with crates, water and lifts.
  - **Study:** a library with a certificate for each qualification.
  - **Contact:** a night sky, fireworks and a mailbox.
- **No game over** — falling in the water only puts the runner back on the dock.
- **Controls** — `←` `→` or `A` `D` to run; `Space`, `↑` or `W` to jump, twice to double
  jump. On touch screens, use the on-screen buttons. The section buttons under the header
  jump straight to a flag.
- **Read CV** — shows the whole CV as one scrolling page; **Play game** returns.
- **Score HUD** — score, high score (kept in `localStorage`) and distance.
- **Sound** — Web Audio blips, toggleable (SFX ON/OFF).
- **Motion- and print-safe** — respects `prefers-reduced-motion`; PDF export prints a
  clean CV.

## Features

### Kept from the previous app, restyled to the paper theme
- **Contact form** — name / email / message, POSTs to a personal serverless SMTP relay
  (`VITE_INTEREST_API_URL`) with validation, timeout + single retry, failure diagnosis,
  and honeypot + timing spam protection. Degrades gracefully when the API is unset/offline.
- **PWA install** — installable on Chromium via `beforeinstallprompt`; an "Install app"
  button (or platform-specific "How to install" steps for Safari/Firefox/Samsung) lives in
  the Contact section.
- **PWA update** — service worker with 60-minute update checks and a user-controlled
  refresh toast.
- **Download as PDF** — `window.print()` swaps the game for a clean printed document.

## Project structure

```
src/
├── App.tsx                    # Composes LivingCv + PWA update/install chrome
├── index.css                  # @theme paper/ink/amber tokens, keyframes, base, print
├── fonts.css                  # Self-hosted @font-face (Spectral / Space Mono / Silkscreen)
├── fonts/                     # woff2 binaries (latin + latin-ext)
├── data/
│   └── cv-data.ts             # All CV content + game section config (flags, coin values)
├── game/
│   ├── level.ts               # Stage layouts built from cv-data
│   ├── physics.ts             # Run, jump, collisions, game events
│   ├── render.ts, scenery.ts, sprites.ts  # Canvas drawing
│   ├── audio.ts               # Blips
│   └── platformerEngine.ts    # Frame loop, camera, zoom, HUD
├── components/
│   ├── LivingCv.tsx           # Orchestrator: cards, reading view, engine wiring
│   ├── CvHeader.tsx           # Title + HUD + Read CV / SFX / PDF
│   ├── CvLevelMap.tsx         # Section buttons
│   ├── TouchControls.tsx      # On-screen run and jump
│   ├── BlockReveal.tsx        # What a ? block holds
│   ├── SectionCard.tsx        # Dialog opened by a flag
│   ├── CvSectionContent.tsx   # Section by id
│   ├── CvProfile / CvExperience / CvSkills / CvProjects / CvEducation / CvContact.tsx
│   ├── CvSectionHeading.tsx   # Shared serif title + pixel eyebrow
│   ├── CvPrintDoc.tsx         # Print-only clean CV
│   ├── InterestForm.tsx       # Contact form (SMTP relay)
│   ├── InstallInstructionsModal.tsx
│   └── UpdatePrompt.tsx
├── hooks/
│   ├── useGameKeys.ts         # Keyboard play
│   ├── useModalDialog.ts      # Dialog focus and Escape
│   ├── usePWAInstall.ts       # Install prompt capture + browser detection
│   └── usePWAUpdate.ts        # Service worker update detection
├── utils/
│   ├── debugLog.ts            # Pub/sub event store (latent diagnosis infra)
│   ├── diagnostics.ts         # Contact-form failure diagnosis (diagnoseFailure)
│   ├── fetchWithTimeout.ts    # fetch + abort-on-timeout
│   ├── pwa.ts                 # Browser detection, standalone check
│   └── validation.ts          # Email pattern, form payload validation
└── test/                      # Vitest + Testing Library
public/icons/                  # Favicon set + PWA icons (ink runner + amber flag motif)
```

## Development

```bash
npm install
npm run dev
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run type-check` | TypeScript check only |
| `npm run build` | TypeScript check + production build |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview production build locally |
| `npm run test` | Run Vitest test suite |
| `npm run test:watch` | Run Vitest in watch mode |

## Customizing

Edit `src/data/cv-data.ts` to update all CV content and the game's section metadata
(flag labels + points). Theme colors and fonts live in `src/index.css` / `src/fonts.css`.

## Environment variables

| Variable | Purpose |
|----------|---------|
| `VITE_INTEREST_API_URL` | External API endpoint for the contact form |

See `.env.example` for reference.

## Deployment

Pushes to `main` automatically deploy to Vercel. Theme color (browser UI = ink) and the PWA
manifest colors are parsed from `src/index.css` at build time, so CSS stays the single
source of truth.

## Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite 7](https://vite.dev/) with `@vitejs/plugin-react`
- [Tailwind CSS v4](https://tailwindcss.com/) via `@tailwindcss/vite` (CSS-first config)
- Self-hosted fonts: Spectral, Space Mono, Silkscreen
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) (Workbox service worker)
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/)
- [Vercel](https://vercel.com/) for deployment

## License

GPL-3.0
