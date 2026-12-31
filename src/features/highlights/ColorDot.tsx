import type { HighlightColor } from '../../core/bookState'
import { COLOR_VALUES } from './colors'

export const ColorDot = ({ color, className = 'size-5' }: { color: HighlightColor; className?: string }) => (
  <span
    aria-hidden
    className={`grid shrink-0 place-items-center rounded-full text-sm leading-none ${className}`}
    style={color === 'underline' ? undefined : { background: COLOR_VALUES[color] }}
  >
    {color === 'underline' && <u>U</u>}
  </span>
)
