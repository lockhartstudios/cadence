import { HIGHLIGHT_COLORS, type HighlightColor } from '../../core/bookState'
import { useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { ColorDot } from './ColorDot'
import { colorName } from './colors'

interface Props {
  /** Top and bottom of the selected text on the screen. */
  top: number
  bottom: number
  onChoose: (color: HighlightColor | null) => void
}

const HEIGHT = 70
/** With the meanings written, they take a few lines. */
const NAMED_HEIGHT = 190

/** Colours to choose from, next to the selected text. */
export function HighlightBar({ top, bottom, onChoose }: Props) {
  const meanings = useUserData((data) => data.settings.meanings)
  // Under the red light every colour looks alike, so their names are needed.
  const nightLight = useUserData((data) => data.settings.nightLight)
  const named = nightLight || HIGHLIGHT_COLORS.some((color) => meanings[color]?.trim())
  const height = named ? NAMED_HEIGHT : HEIGHT
  const y = Math.max(8, bottom + height < innerHeight ? bottom + 16 : top - height)
  // The area that answers to a finger is larger than the dot.
  const dot = 'relative grid size-7 place-items-center rounded-full after:absolute after:-inset-x-1.5 after:-inset-y-2'
  return (
    <div
      data-highlight-bar
      role="toolbar"
      aria-label={strings.highlights.toolbar}
      style={{ top: y }}
      className={`glass fixed left-1/2 z-60 flex -translate-x-1/2 items-center text-ink ${named ? 'w-max max-w-[min(94vw,30rem)] flex-wrap gap-1 rounded-[24px] p-2' : 'gap-3 rounded-full px-3.5 py-2'}`}
      onPointerDown={(event) => event.preventDefault()} // keeps the text selected
    >
      {HIGHLIGHT_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={colorName(color, meanings)}
          className={named ? 'flex min-h-11 items-center gap-2 rounded-full px-2.5 text-[15px]' : dot}
          onClick={() => onChoose(color)}
        >
          <ColorDot color={color} className={named ? 'size-5' : 'size-7'} />
          {named && colorName(color, meanings)}
        </button>
      ))}
      <button
        type="button"
        aria-label={strings.highlights.removeHighlight}
        className={named ? 'grid size-11 place-items-center' : dot}
        onClick={() => onChoose(null)}
      >
        ✕
      </button>
    </div>
  )
}
