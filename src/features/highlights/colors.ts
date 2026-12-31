import type { CSSProperties } from 'react'
import { HIGHLIGHT_COLORS, type HighlightColor } from '../../core/bookState'
import type { Settings } from '../../core/settings'
import { strings } from '../../strings'

export const COLOR_VALUES: Record<Exclude<HighlightColor, 'underline'>, string> = {
  yellow: '#f0d33c',
  green: '#98dd82',
  blue: '#97b8f8',
  pink: '#fa9aae',
  purple: '#c4aef5',
}

/** Backgrounds of a highlight card and the text over them. The first ones match the colours above. */
export const CARD_COLORS = [
  ['#ffe06b', '#33290a'],
  ['#bfe8b4', '#15300f'],
  ['#b7d9ff', '#0d2847'],
  ['#ffc4d6', '#4a0f25'],
  ['#dcc8ff', '#2a1450'],
  ['#1c1c1e', '#ffffff'],
] as const

/** The card that goes with the colour of a highlight. */
export const cardColorOf = (color: HighlightColor): number => HIGHLIGHT_COLORS.indexOf(color)

export function highlightStyle(color: HighlightColor): CSSProperties {
  return color === 'underline'
    ? { textDecoration: 'underline 2px var(--accent)', textUnderlineOffset: 4 }
    : { background: `color-mix(in srgb, ${COLOR_VALUES[color]} 45%, var(--page))` }
}

/** What the reader decided it means, or else the name of the colour. */
export const colorName = (color: HighlightColor, meanings: Settings['meanings']): string =>
  meanings[color]?.trim() || strings.highlights.colors[color]
