import type { CSSProperties } from 'react'
import type { HighlightColor } from '../../core/bookState'

export const COLOR_VALUES: Record<Exclude<HighlightColor, 'underline'>, string> = {
  yellow: '#f0d33c',
  green: '#98dd82',
  blue: '#97b8f8',
  pink: '#fa9aae',
  purple: '#c4aef5',
}

export function highlightStyle(color: HighlightColor): CSSProperties {
  return color === 'underline'
    ? { textDecoration: 'underline 2px var(--accent)', textUnderlineOffset: 4 }
    : { background: `color-mix(in srgb, ${COLOR_VALUES[color]} 50%, var(--page))` }
}
