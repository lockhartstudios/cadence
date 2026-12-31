import type { ReaderEngine } from '../../core/engine'
import type { CSSProperties } from 'react'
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
        // Long words shrink just enough to fit in any screen. On a computer the size follows its height.
        style={{ '--size': size, '--fit': `${130 / word.length}cqi` } as CSSProperties}
        className="grid size-full grid-cols-[2fr_auto_3fr] text-[length:min(calc(var(--size)*1px),var(--fit))] wide:grid-cols-[9fr_auto_11fr] wide:text-[length:min(calc(var(--size)*0.38dvh),var(--fit))] items-center overflow-hidden font-book whitespace-pre"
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
