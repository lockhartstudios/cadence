import { HIGHLIGHT_COLORS, type HighlightColor } from '../../core/bookState'
import { strings } from '../../strings'
import { COLOR_VALUES } from './colors'

interface Props {
  /** Top and bottom of the selected text on the screen. */
  top: number
  bottom: number
  onChoose: (color: HighlightColor | null) => void
}

const HEIGHT = 70

/** Colours to choose from, next to the selected text. */
export function HighlightBar({ top, bottom, onChoose }: Props) {
  const y = Math.max(8, bottom + HEIGHT < innerHeight ? bottom + 16 : top - HEIGHT)
  // The area that answers to a finger is larger than the dot.
  const dot = 'relative grid size-7 place-items-center rounded-full after:absolute after:-inset-x-1.5 after:-inset-y-2'
  return (
    <div
      data-highlight-bar
      role="toolbar"
      aria-label={strings.highlights.toolbar}
      style={{ top: y }}
      className="fixed left-1/2 z-60 flex -translate-x-1/2 items-center gap-3 rounded-full border border-line bg-page px-3.5 py-2 shadow-[0_6px_20px_#0006]"
      onPointerDown={(event) => event.preventDefault()} // keeps the text selected
    >
      {HIGHLIGHT_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={strings.highlights.colors[color]}
          className={dot}
          style={color === 'underline' ? undefined : { background: COLOR_VALUES[color] }}
          onClick={() => onChoose(color)}
        >
          {color === 'underline' && <u>U</u>}
        </button>
      ))}
      <button
        type="button"
        aria-label={strings.highlights.removeHighlight}
        className={dot}
        onClick={() => onChoose(null)}
      >
        ✕
      </button>
    </div>
  )
}
