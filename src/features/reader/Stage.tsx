import type { CSSProperties } from 'react'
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

/** As tall as the size chosen, not as the word: long words shrink and the lines must not move. */
const BAND =
  'pointer-events-none absolute top-1/2 h-[min(100%,calc(var(--size)*4.4px))] -translate-y-1/2 wide:h-[min(100%,calc(var(--size)*1.15dvh))]'
const MARK = 'absolute left-0 h-[17%] w-0.5 -translate-x-1/2 bg-ink'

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
        // Long words shrink just enough to fit in any screen. On a computer the size follows its height.
        style={{ '--size': size, '--fit': `${130 / word.length}cqi` } as CSSProperties}
        className="grid size-full grid-cols-[2fr_auto_3fr] grid-rows-[100%] text-[length:min(calc(var(--size)*1px),var(--fit))] relative wide:grid-cols-[9fr_auto_11fr] wide:text-[length:min(calc(var(--size)*0.38dvh),var(--fit))] items-center overflow-hidden text-(--word,var(--ink)) font-book whitespace-pre"
      >
        {/* Show where to rest the eyes: the marks hang from the cell of the focus letter, which never moves. */}
        <span aria-hidden data-testid="guides" className={`${BAND} inset-x-0 border-y-2 border-ink/45`} />
        <span className="col-start-1 row-start-1 text-right">{word.slice(0, focus)}</span>
        <span className="relative col-start-2 row-start-1 grid h-full items-center">
          <span aria-hidden className={`${BAND} left-1/2 w-0`}>
            <span data-testid="mark" className={`${MARK} top-0`} />
            <span className={`${MARK} bottom-0`} />
          </span>
          <span data-testid="focus" className="font-semibold text-focus">
            {word[focus]}
          </span>
        </span>
        <span className="col-start-3 row-start-1 text-left">{word.slice(focus + 1)}</span>
      </button>
    </div>
  )
}
