/**
 * Draw the three social share cards in public/share.
 *
 * Requirement: the cards show the platformer a visitor will actually get.
 * Approach: one HTML layout screenshotted at each size. Copy comes from cv-data and
 *   the runner from the game's own sprite, so neither can drift from the site.
 * Alternatives considered:
 *   - Hand-edited PNGs: Rejected — no source to edit when the game or CV changes.
 *   - sharp + SVG: Rejected — it cannot use the self-hosted woff2 fonts.
 *
 * Run after changing the name, title, quote, links or runner art:
 *   NODE_PATH=$(npm root -g) node scripts/build-share-cards.mjs
 * Needs Playwright with Chromium; not a dependency, as the PNGs are committed.
 */

import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { chromium } = createRequire(import.meta.url)('playwright')

async function load(entry) {
  const dir = mkdtempSync(join(tmpdir(), 'see-veo-card-'))
  try {
    const outfile = join(dir, 'out.mjs')
    await build({ entryPoints: [join(ROOT, entry)], outfile, bundle: true, format: 'esm' })
    return await import(pathToFileURL(outfile).href)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const { cvData } = await load('src/data/cv-data.ts')
const { sprites } = await load('src/game/sprites.ts')
const { personal } = cvData

// Theme tokens come from index.css, the single palette.
const css = readFileSync(join(ROOT, 'src/index.css'), 'utf8')
const token = (name) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]+)`, 'i'))[1]
const INK = token('text')
const AMBER = token('accent')
const PAPER = token('background')
const SHEET = token('surface')
const MUTED = token('text-muted')
const DIM = token('text-dim')
const LINK = token('link')

const font = (family, file, weight, style = 'normal') => {
  const data = readFileSync(join(ROOT, 'src/fonts', file)).toString('base64')
  return `@font-face{font-family:${family};font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${data})}`
}
const fonts = [
  font('Spectral', 'spectral-400-italic-latin.woff2', 400, 'italic'),
  font('Spectral', 'spectral-700-latin.woff2', 700),
  font('SpaceMono', 'space-mono-400-latin.woff2', 400),
  font('SpaceMono', 'space-mono-700-latin.woff2', 700),
  font('Silkscreen', 'silkscreen-400-latin.woff2', 400),
  font('Silkscreen', 'silkscreen-700-latin.woff2', 700),
].join('')

const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`
const outline = `stroke="${INK}" stroke-width="3"`

/** The game scene: hills, a platform with coins, ? blocks, the jumping runner, a flag. */
function scene(width, height) {
  const g = height - 4
  const at = (fraction) => Math.round(width * fraction)
  const px = 7
  const jump = sprites.jump
  const runnerX = at(0.485)
  const runnerTop = g - 52 - jump.length * px
  const runner = jump
    .flatMap((line, r) =>
      [...line].map((ch, c) =>
        ch === '.'
          ? ''
          : rect(runnerX + (c - 5) * px, runnerTop + r * px, px + 0.3, px + 0.3,
              ch === 'W' ? SHEET : ch === 'A' ? AMBER : INK),
      ),
    )
    .join('')
  const coin = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="${AMBER}" ${outline}/>`
  const block = (x, hit) =>
    rect(x, g - 196, 48, 48, hit ? SHEET : AMBER, outline) +
    (hit ? '' : `<text x="${x + 24}" y="${g - 162}" class="q">?</text>`)
  const ledge = (x, y, w) => rect(x, y, w, 20, SHEET, outline)
  const flagX = at(0.88)
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <g fill="${INK}" opacity="0.08">
      <ellipse cx="${at(0.12)}" cy="${g}" rx="180" ry="74"/>
      <ellipse cx="${at(0.82)}" cy="${g}" rx="230" ry="96"/>
    </g>
    ${ledge(at(0.17), g - 92, 160)}
    ${[30, 80, 130].map((dx) => coin(at(0.17) + dx, g - 126)).join('')}
    ${block(runnerX - 24, true)}${block(runnerX + 76, false)}${block(runnerX + 176, false)}
    ${coin(runnerX, g - 224)}
    ${runner}
    ${rect(flagX, g - 150, 5, 150, INK)}
    <path d="M${flagX + 5} ${g - 150} l46 3 -14 13 14 13 -46 3z" fill="${AMBER}"/>
    ${rect(0, g, width, 3, INK)}
  </svg>`
}

const page = (body, width, height) => `<!doctype html><meta charset="utf-8"><style>
${fonts}
*{margin:0;padding:0;box-sizing:border-box}
body{width:${width}px;height:${height}px;overflow:hidden;background:${PAPER};color:${INK};
  font-family:SpaceMono;display:flex;flex-direction:column}
body::after{content:"";position:fixed;inset:0;
  background:repeating-linear-gradient(0deg,rgba(43,33,24,.045) 0 1px,transparent 1px 3px)}
svg{display:block;flex:none}
.q{font:700 24px Silkscreen;fill:${INK};text-anchor:middle}
.bar{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(43,33,24,.25);
  padding-bottom:18px;font-size:17px;letter-spacing:.2em;text-transform:uppercase}
.bar span{color:${DIM}} .bar b{font-weight:400;color:${INK}}
.tag{font:400 18px Silkscreen;color:${LINK};letter-spacing:.1em}
h1{font:700 1em/1 Spectral;letter-spacing:-.015em}
.title{font:italic 400 1em Spectral;color:${MUTED}}
.quote{font:italic 400 1em/1.45 Spectral}
.foot{display:flex;justify-content:space-between;gap:20px;color:${MUTED};font-size:16px}
.foot strong{color:${INK}}
</style><body>${body}</body>`

const bar = `<div class="bar"><div><b>${personal.name}</b> <span>· Curriculum Vitae</span></div></div>`
const stacked = personal.name.split(' ').join('<br>')

const cards = {
  'og-card': [1200, 630, `
    <div style="padding:40px 60px 0">${bar}
      <h1 style="font-size:112px;margin-top:30px">${personal.name}</h1>
      <p class="title" style="font-size:31px">${personal.title}</p>
      <p class="quote" style="font-size:25px;margin-top:16px">“${personal.quote}”</p>
    </div>
    <div style="margin-top:auto">${scene(1200, 250)}</div>
    <div class="foot" style="padding:14px 60px 18px">
      <span>A living CV you can <strong>play through</strong> · ${personal.linkedin.label}</span>
      <span>Cape Town, ZA</span></div>`],
  'square-card': [1080, 1080, `
    <div style="padding:60px 72px 0">${bar}
      <p class="tag" style="margin-top:56px">■ A LIVING CV YOU CAN PLAY THROUGH</p>
      <h1 style="font-size:152px;margin-top:40px">${stacked}</h1>
      <p class="title" style="font-size:37px;margin-top:22px">${personal.title}</p>
      <p class="quote" style="font-size:33px;margin-top:24px">“${personal.quote}”</p>
    </div>
    <div style="margin-top:auto">${scene(1080, 270)}</div>
    <div class="foot" style="padding:24px 72px 32px">
      <span>${personal.linkedin.label}</span><span>Cape Town, ZA</span></div>`],
  'story-card': [1080, 1920, `
    <div style="padding:140px 84px 0">${bar}
      <p class="tag" style="margin-top:100px">■ A LIVING CV YOU CAN PLAY THROUGH</p>
      <h1 style="font-size:176px;margin-top:100px">${stacked}</h1>
      <p class="title" style="font-size:44px;margin-top:40px">${personal.title}</p>
      <p class="quote" style="font-size:46px;margin-top:90px">“${personal.quote}”</p>
    </div>
    <div style="margin-top:auto;zoom:1.5">${scene(720, 300)}</div>
    <div style="text-align:center;padding:60px 40px 50px;color:${MUTED};font-size:22px;line-height:1.7">
      <p style="font:700 32px Silkscreen;color:${INK};letter-spacing:.15em">▶ TAP TO <span style="color:${LINK}">PLAY THE CV</span></p>
      <p>${personal.linkedin.label} · ${personal.github.label}</p>
      <p>${personal.location.toUpperCase()}</p></div>`],
}

const browser = await chromium.launch()
try {
  for (const [name, [width, height, body]] of Object.entries(cards)) {
    const tab = await browser.newPage({ viewport: { width, height } })
    await tab.setContent(page(body, width, height))
    await tab.evaluate(() => document.fonts.ready)
    await tab.screenshot({ path: join(ROOT, 'public/share', `${name}.png`) })
    await tab.close()
  }
} finally {
  await browser.close()
}
console.log(`wrote ${Object.keys(cards).length} cards to public/share`)
