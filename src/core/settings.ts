import { HIGHLIGHT_COLORS, type HighlightColor } from './bookState'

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
  /** Red light over everything, for reading at night. */
  nightLight: boolean
  /** Size of the word being read, in pixels. */
  wordSize: number
  /** Minutes to read each day, week and month, and books to finish in a year. */
  goal: number
  goalWeek: number
  goalMonth: number
  goalYear: number
  /** What each highlight colour stands for; missing or empty if it keeps its own name. */
  meanings: Partial<Record<HighlightColor, string>>
  language: Language
  /** How the library is shown. */
  layout: Layout
  sort: Sort
}

export const WPM = { min: 100, max: 900, step: 25 }
export const GAP = { min: 0, max: 1200, step: 100 }
export const GOAL = { min: 5, max: 180, step: 5 }
export const GOAL_WEEK = { min: 30, max: 1200, step: 10 }
export const GOAL_MONTH = { min: 60, max: 5400, step: 30 }
export const GOAL_YEAR = { min: 1, max: 100, step: 1 }
export const MEANING_LENGTH = 24
export const WORD_SIZE = { min: 22, max: 48, step: 2 }
export const DEFAULT_SETTINGS: Settings = {
  wpm: 275,
  gap: 400,
  follow: false,
  font: 'literata',
  theme: 'night',
  nightLight: false,
  wordSize: 32,
  goal: 20,
  goalWeek: 140,
  goalMonth: 600,
  goalYear: 12,
  meanings: {},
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

function cleanMeanings(value: unknown): Settings['meanings'] {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const meanings: Settings['meanings'] = {}
  for (const color of HIGHLIGHT_COLORS) {
    const text = raw[color]
    if (typeof text === 'string' && text) meanings[color] = text.slice(0, MEANING_LENGTH)
  }
  return meanings
}

/** Accepts anything (old data, an edited backup) and returns settings that work. */
export function cleanSettings(value: unknown): Settings {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof Settings, unknown>>
  const goal = inRange(raw.goal, GOAL, DEFAULT_SETTINGS.goal)
  return {
    wpm: inRange(raw.wpm, WPM, DEFAULT_SETTINGS.wpm),
    gap: inRange(raw.gap, GAP, DEFAULT_SETTINGS.gap),
    follow: typeof raw.follow === 'boolean' ? raw.follow : DEFAULT_SETTINGS.follow,
    font: FONTS.find((font) => font.id === raw.font)?.id ?? DEFAULT_SETTINGS.font,
    nightLight: raw.nightLight === true,
    theme: oneOf(THEMES, raw.theme, DEFAULT_SETTINGS.theme),
    wordSize: inRange(raw.wordSize, WORD_SIZE, DEFAULT_SETTINGS.wordSize),
    goal,
    // Until chosen, the longer goals follow from the daily one.
    goalWeek: inRange(raw.goalWeek ?? goal * 7, GOAL_WEEK, DEFAULT_SETTINGS.goalWeek),
    goalMonth: inRange(raw.goalMonth ?? goal * 30, GOAL_MONTH, DEFAULT_SETTINGS.goalMonth),
    goalYear: inRange(raw.goalYear, GOAL_YEAR, DEFAULT_SETTINGS.goalYear),
    meanings: cleanMeanings(raw.meanings),
    language: oneOf(LANGUAGES, raw.language, DEFAULT_SETTINGS.language),
    layout: oneOf(LAYOUTS, raw.layout, DEFAULT_SETTINGS.layout),
    sort: oneOf(SORTS, raw.sort, DEFAULT_SETTINGS.sort),
  }
}
