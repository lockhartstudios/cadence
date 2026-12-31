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

export interface Settings {
  /** Words per minute. */
  wpm: number
  /** Extra milliseconds after each sentence. */
  gap: number
  /** Show the book text under the word while reading. */
  follow: boolean
  font: FontId
}

export const WPM = { min: 100, max: 900, step: 25 }
export const GAP = { min: 0, max: 1200, step: 100 }
export const DEFAULT_SETTINGS: Settings = { wpm: 275, gap: 400, follow: true, font: 'literata' }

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
  }
}
