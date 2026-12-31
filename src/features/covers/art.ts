/**
 * Cover drawings: one for each classic, and patterns for books that bring no cover. They are SVG
 * text, so they can be shown as an image and also drawn on a highlight card.
 */
export interface Art {
  /** Title, already cut in lines. */
  lines: string[]
  author: string
  ground: string
  /** Colour of the title, and of the author at the bottom. */
  ink: string
  foot: string
  drawing: string
  /** For long titles over a drawing that leaves less room. */
  small?: boolean
}

const circle = (x: number, y: number, r: number, fill: string, more = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`
const path = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const line = (d: string, stroke: string, width: number) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`

const classic = (
  lines: string[],
  author: string,
  ground: string,
  ink: string,
  drawing: string,
  foot = '#fff',
): Art => ({ lines, author, ground, ink, foot, drawing })

export const CLASSICS: Record<string, Art> = {
  alice: classic(
    ['Alice in', 'Wonderland'],
    'Lewis Carroll',
    '#e8542f',
    '#fff3dc',
    [88, 70, 52, 35, 18]
      .map((r, i) =>
        circle(104 + i * 4, 176 + i * 4, r * 0.92, ['#f7b733', '#c93a20', '#fff3dc', '#1f2a44', '#0b0f1c'][i]!),
      )
      .join(''),
    '#fff3dc',
  ),
  time: classic(
    ['The Time', 'Machine'],
    'H. G. Wells',
    '#0f4c5c',
    '#fff',
    circle(100, 190, 66, '#f2a541') +
      [176, 198, 216, 232, 246]
        .map((y, i) => `<rect y="${y}" width="200" height="${4 + i * 2}" fill="#0f4c5c"/>`)
        .join('') +
      path('M0 252h200v48H0z', '#0a3340'),
  ),
  jekyll: classic(
    ['Jekyll &', 'Hyde'],
    'R. L. Stevenson',
    '#274035',
    '#f3e6cf',
    path('M100 118a68 74 0 000 148z', '#f3e6cf') +
      path('M100 118a68 74 0 010 148z', '#c8412f') +
      circle(76, 182, 9, '#274035') +
      path('M112 172l32 10-32 10z', '#1a1410') +
      line('M66 226q17 12 34 8', '#274035', 5) +
      line('M100 234q22-4 38-22', '#1a1410', 5),
  ),
  island: classic(
    ['Treasure', 'Island'],
    'R. L. Stevenson',
    '#ffcf56',
    '#17414a',
    circle(142, 142, 28, '#fff') +
      path('M0 226h200v74H0z', '#1b7f8c') +
      path('M30 232c30-34 100-34 134 0z', '#b5651d') +
      line('M92 210q-2-40 10-66', '#5b3314', 7) +
      path(
        'M102 146c-28-20-48-8-52 12 18-12 34-12 52-12zm0 0c24-24 46-12 52 6-18-8-34-8-52-6zm0 0c-4-30 16-38 34-32-14 8-24 18-34 32z',
        '#1e5f3b',
      ),
  ),
  frank: classic(
    ['Franken-', 'stein'],
    'Mary Shelley',
    '#2d3e2f',
    '#eaf5c8',
    path('M118 92 54 200h42l-18 78 74-112h-44z', '#d8f04a'),
  ),
  drac: classic(
    ['Dracula'],
    'Bram Stoker',
    '#17131c',
    '#fff',
    circle(132, 158, 48, '#c1121f') + path('M0 300V236l30-22v-48l12-22 12 22v40h22v-64l14-26 14 26v78l34 14 62-10v76z', '#000'),
  ),
  sher: classic(
    ['Sherlock', 'Holmes'],
    'A. Conan Doyle',
    '#6b2737',
    '#fbe9d0',
    line('M124 214l44 48', '#fbe9d0', 16) +
      circle(88, 176, 56, '#fbe9d0') +
      circle(88, 176, 43, '#e09f3e') +
      circle(88, 168, 11, '#6b2737') +
      path('M80 172h16l5 28H75z', '#6b2737'),
  ),
  pride: classic(
    ['Pride and', 'Prejudice'],
    'Jane Austen',
    '#f3c6cf',
    '#5a1230',
    circle(78, 190, 54, '#d1495b') + circle(124, 190, 54, '#5a1230', 'fill-opacity=".85"'),
    '#5a1230',
  ),
  jane: classic(
    ['Jane Eyre'],
    'Charlotte Brontë',
    '#39415f',
    '#fff',
    circle(140, 130, 24, '#f7e7b2') +
      path('M0 210q60-40 120-6t80-10v106H0z', '#5d6a93') +
      path('M0 248q70-34 200 4v48H0z', '#1d2238'),
  ),
  moby: classic(
    ['Moby-Dick'],
    'Herman Melville',
    '#bcd9de',
    '#12303d',
    path('M92 236c4-40-6-60-52-78 32-10 54 0 62 22 8-22 30-32 62-22-46 18-56 38-52 78z', '#12303d') +
      path('M0 226q25-16 50 0t50 0 50 0 50 0v74H0z', '#2f6f86'),
  ),
  quij: classic(
    ['Don', 'Quijote'],
    'Miguel de Cervantes',
    '#e3a02b',
    '#3a1c0d',
    path('M0 250q100-46 200 0v50H0z', '#9c3d1b') +
      path('M80 250l10-78h30l10 78z', '#fff6e3') +
      path('M88 174l17-20 17 20z', '#3a1c0d') +
      line('M105 172l48-42M105 172l-44-46M105 172l46 40M105 172l-46 42', '#3a1c0d', 7),
  ),
  nela: classic(
    ['Marianela'],
    'B. Pérez Galdós',
    '#f0785a',
    '#2b1430',
    circle(60, 150, 26, '#ffe3b0') +
      path('M0 240l48-62 34 40 46-78 72 92v68H0z', '#7b3b5e') +
      path('M128 140l-20 34 14-6 10 12 10-10 12 6z', '#fff') +
      path('M0 262q90-26 200 0v38H0z', '#2b1430'),
  ),
}

/** Ground, two shapes, and the title colour. */
const PALETTES = [
  ['#1d3557', '#f4a261', '#e63946', '#fff'],
  ['#e76f51', '#264653', '#f4d9a0', '#fff'],
  ['#1b7f5c', '#f6d55c', '#0d3b2c', '#fff'],
  ['#f2c230', '#1a1a1a', '#d7263d', '#1a1a1a'],
  ['#243b6b', '#8ecae6', '#ffb703', '#fff'],
  ['#8c2f39', '#f7b267', '#3d1308', '#fff'],
  ['#dfe7d8', '#3f6c51', '#e07a5f', '#1f3326'],
  ['#22223b', '#c9ada7', '#e56b6f', '#fff'],
] as const

const PATTERNS: ((a: string, b: string) => string)[] = [
  (a, b) => circle(140, 200, 78, a) + circle(70, 240, 46, b),
  (a, b) => path('M0 300V200a100 100 0 01200 0v100z', a) + path('M50 300v-80a50 50 0 01100 0v80z', b),
  (a, b) =>
    [0, 1, 2, 3]
      .map((i) => path(`M0 ${160 + i * 36}q50-34 100 0t100 0v18q-50 34-100 0t-100 0z`, i % 2 ? b : a))
      .join(''),
  (a, b) => circle(132, 170, 40, b) + path('M0 262l66-92 44 58 34-40 56 74v38H0z', a),
  (a, b) => [0, 1, 2, 3].map((i) => path(`M${i * 50} 300V${150 + ((i * 53) % 90)}h40v200z`, i % 2 ? b : a)).join(''),
]

const NORMAL = 12
const SMALL_LINE = 15
const MAX_LINES = 4

/** Cuts a title in short lines; what does not fit ends in "…". */
export function titleLines(title: string, LINE = NORMAL): string[] {
  const lines: string[] = []
  for (const word of title.trim().split(/\s+/)) {
    const last = lines.at(-1)
    if (last !== undefined && `${last} ${word}`.length <= LINE) lines[lines.length - 1] = `${last} ${word}`
    else if (word.length <= LINE) lines.push(word)
    else {
      // A very long word, such as a file name.
      for (let at = 0; at < word.length; at += LINE - 1)
        lines.push(word.slice(at, at + LINE - 1) + (at + LINE - 1 < word.length ? '-' : ''))
    }
  }
  if (lines.length <= MAX_LINES) return lines
  return [...lines.slice(0, MAX_LINES - 1), `${lines[MAX_LINES - 1]!.slice(0, LINE - 1).replace(/[-\s]$/, '')}…`]
}

/** Behind the author, which must read well over any pattern. */
const shade = path('M0 264h200v36H0z', '#000', 'fill-opacity=".45"')

/** The same title always gets the same cover. */
export function generatedArt(title: string, author: string): Art {
  let hash = 7
  for (const letter of title) hash = (hash * 31 + letter.codePointAt(0)!) >>> 0
  return pattern(title, author, hash >>> 4, hash)
}

function pattern(title: string, author: string, shape: number, palette: number): Art {
  const [ground, a, b, ink] = PALETTES[palette % PALETTES.length]!
  const drawing = PATTERNS[shape % PATTERNS.length]!(a, b) + shade
  return { lines: titleLines(title), author, ground, ink, foot: '#fff', drawing }
}

const PATTERN_DESIGNS = 16

/**
 * Covers to choose from for any book: the drawings of the classics, then the patterns. The names are
 * saved with the book, so they cannot change.
 */
export const DESIGNS: string[] = [
  ...Object.keys(CLASSICS),
  ...Array.from({ length: PATTERN_DESIGNS }, (_, n) => `pattern-${n}`),
]

export function designArt(design: string, title: string, author: string): Art {
  const drawn = CLASSICS[design]
  if (!drawn) {
    const n = Number(design.replace('pattern-', ''))
    return Number.isInteger(n) && n >= 0 ? pattern(title, author, n, n) : generatedArt(title, author)
  }
  const lines = titleLines(title)
  const small = lines.length > 2
  return { ...drawn, author, lines: small ? titleLines(title, SMALL_LINE) : lines, small }
}

const escape = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`)

export function coverSvg({ lines, author, ground, ink, foot, drawing, small }: Art): string {
  const title = lines
    .map((text, n) => `<text x="17" y="${small ? 36 + n * 22 : 42 + n * 30}" font-size="${small ? 19 : 27}" font-weight="700">${escape(text)}</text>`)
    .join('')
  const name = author.length > 26 ? `${author.slice(0, 25)}…` : author
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 200 300">` +
    `<path fill="${ground}" d="M0 0h200v300H0z"/>${drawing}<path fill-opacity=".13" d="M0 0h6v300H0z"/>` +
    `<g fill="${ink}" font-family="ui-serif,'New York',Georgia,serif">${title}</g>` +
    `<text x="17" y="286" fill="${foot}" font-size="13" font-family="-apple-system,system-ui,sans-serif">${escape(name)}</text></svg>`
  )
}
