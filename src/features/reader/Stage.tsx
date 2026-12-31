import type { ReaderEngine } from '../../core/engine'
import { focusIndex } from '../../core/timing'
import { useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { useEngine } from './useEngine'

interface Props {
  engine: ReaderEngine
  className: string
  onTap: () => void
}

/** The word being read. Its focus letter always stays at the same point. */
export function Stage({ engine, className, onTap }: Props) {
  const word = useEngine(engine, (e) => e.book.words[e.getState().index]!)
  const size = useUserData((data) => data.settings.wordSize)
  const focus = focusIndex(word)
  return (
    <div className={`@container ${className}`}>
      <button
        type="button"
        aria-label={strings.reader.stage}
        onClick={onTap}
        // Long words shrink just enough to fit in any screen.
        style={{ fontSize: `min(${size}px, ${130 / word.length}cqi)` }}
        className="grid size-full grid-cols-[2fr_auto_3fr] items-center overflow-hidden font-book whitespace-pre"
      >
        <span className="text-right">{word.slice(0, focus)}</span>
        <span data-testid="focus" className="font-semibold text-focus">
          {word[focus]}
        </span>
        <span className="text-left">{word.slice(focus + 1)}</span>
      </button>
    </div>
  )
}
