import type { ReaderEngine } from '../../core/engine'
import { focusIndex } from '../../core/timing'
import { strings } from '../../strings'
import { useEngine } from './useEngine'

const LONG_WORD = 13

/** The word being read. Its focus letter always stays at the same point, between the two marks. */
export function Stage({ engine, className }: { engine: ReaderEngine; className: string }) {
  const word = useEngine(engine, (e) => e.book.words[e.getState().index]!)
  const focus = focusIndex(word)
  const size = word.length > LONG_WORD ? 'text-[min(7vw,1.7rem)]' : 'text-[clamp(1.7rem,8vw,2.8rem)]'
  const tick = 'absolute left-[calc((100%-0.6em)*0.4+0.3em)] h-6 border-l-2 border-ink'
  return (
    <button
      type="button"
      aria-label={strings.reader.stage}
      onClick={() => engine.toggle()}
      className={`relative grid w-full grid-cols-[2fr_auto_3fr] items-center overflow-hidden border-y-2 border-ink bg-page font-book whitespace-pre ${size} ${className}`}
    >
      <span className={`${tick} top-0`} />
      <span className={`${tick} bottom-0`} />
      <span className="text-right">{word.slice(0, focus)}</span>
      <span data-testid="focus" className="font-semibold text-focus">
        {word[focus]}
      </span>
      <span className="text-left">{word.slice(focus + 1)}</span>
    </button>
  )
}
