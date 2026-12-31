/**
 * Same choices as the original app. `legacy` is the value it used to save. Literata, Garamond,
 * Merriweather and Atkinson are part of the app (see main.tsx); the others come with the phone.
 */
export const FONTS = [
  {
    id: 'literata',
    label: 'Literata',
    css: "'Literata Variable', Literata, Georgia, serif",
    legacy: 'Literata,serif',
  },
  {
    id: 'georgia',
    label: 'Georgia',
    css: 'Georgia, serif',
    legacy: 'Georgia,serif',
  },
  {
    id: 'palatino',
    label: 'Palatino',
    css: 'Palatino, Georgia, serif',
    legacy: "'Palatino',serif",
  },
  {
    id: 'charter',
    label: 'Charter',
    css: 'Charter, Georgia, serif',
    legacy: 'Charter,serif',
  },
  {
    id: 'iowan',
    label: 'Iowan',
    css: "'Iowan Old Style', Georgia, serif",
    legacy: "'Iowan Old Style',serif",
  },
  {
    id: 'new-york',
    label: 'New York',
    css: 'ui-serif, Georgia, serif',
    legacy: 'ui-serif,serif',
  },
  {
    id: 'garamond',
    label: 'Garamond',
    css: "'EB Garamond', Georgia, serif",
    legacy: "'EB Garamond',serif",
  },
  {
    id: 'merriweather',
    label: 'Merriweather',
    css: 'Merriweather, Georgia, serif',
    legacy: 'Merriweather,serif',
  },
  {
    id: 'atkinson',
    label: 'Atkinson Hyperlegible',
    css: "'Atkinson Hyperlegible', sans-serif",
    legacy: "'Atkinson Hyperlegible',sans-serif",
  },
  {
    id: 'san-francisco',
    label: 'San Francisco',
    css: '-apple-system, system-ui, sans-serif',
    legacy: '-apple-system,sans-serif',
  },
] as const

export type FontId = (typeof FONTS)[number]['id']

export const THEMES = ['white', 'paper', 'gray', 'night'] as const
export type ThemeId = (typeof THEMES)[number]
export const LANGUAGES = ['auto', 'en', 'es'] as const
export type Language = (typeof LANGUAGES)[number]
export const LAYOUTS = ['grid', 'list'] as const
export type Layout = (typeof LAYOUTS)[number]
export const SORTS = ['recent', 'title', 'author'] as const
export type Sort = (typeof SORTS)[number]
export const GOALS = [10, 20, 30, 45] as const

export interface Settings {
  /** Words per minute. */
  wpm: number
  /** Extra milliseconds after each sentence. */
  gap: number
  /** Show the book text under the word. */
  follow: boolean
  font: FontId
  /** Colours of the reader; the rest of the app is always dark. */
  theme: ThemeId
  /** Size of the word being read, in pixels. */
  wordSize: number
  /** Minutes to read each day. */
  goal: number
  language: Language
  /** How the library is shown. */
  layout: Layout
  sort: Sort
}

export const WPM = { min: 100, max: 900, step: 25 }
export const GAP = { min: 0, max: 1200, step: 100 }
export const WORD_SIZE = { min: 22, max: 48, step: 2 }
export const DEFAULT_SETTINGS: Settings = {
  wpm: 275,
  gap: 400,
  follow: false,
  font: 'literata',
  theme: 'night',
  wordSize: 32,
  goal: 20,
  language: 'auto',
  layout: 'grid',
  sort: 'recent',
}

const oneOf = <T>(options: readonly T[], value: unknown, fallback: T): T =>
  options.find((option) => option === value) ?? fallback

function inRange(value: unknown, { min, max, step }: typeof WPM, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.max(min, Math.min(max, Math.round(value / step) * step))
}

/** Accepts anything (old data, an edited backup) and returns settings that work. */
export function cleanSettings(value: unknown): Settings {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof Settings, unknown>>
  return {
    wpm: inRange(raw.wpm, WPM, DEFAULT_SETTINGS.wpm),
    gap: inRange(raw.gap, GAP, DEFAULT_SETTINGS.gap),
    follow: typeof raw.follow === 'boolean' ? raw.follow : DEFAULT_SETTINGS.follow,
    font: FONTS.find((font) => font.id === raw.font)?.id ?? DEFAULT_SETTINGS.font,
    theme: oneOf(THEMES, raw.theme, DEFAULT_SETTINGS.theme),
    wordSize: inRange(raw.wordSize, WORD_SIZE, DEFAULT_SETTINGS.wordSize),
    goal: oneOf<number>(GOALS, raw.goal, DEFAULT_SETTINGS.goal),
    language: oneOf(LANGUAGES, raw.language, DEFAULT_SETTINGS.language),
    layout: oneOf(LAYOUTS, raw.layout, DEFAULT_SETTINGS.layout),
    sort: oneOf(SORTS, raw.sort, DEFAULT_SETTINGS.sort),
  }
}
