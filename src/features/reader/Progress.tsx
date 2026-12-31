import type { ReaderEngine } from '../../core/engine'
import { strings } from '../../strings'
import { useEngine } from './useEngine'

const time = (ms: number) => strings.duration(Math.round(ms / 60000))

export function TimeLeft({ engine }: { engine: ReaderEngine }) {
  const text = useEngine(engine, (e) => {
    const t = e.times()
    return strings.reader.timeLeft(time(t.chapterLeft), time(t.chapterTotal), time(t.bookLeft), time(t.bookTotal))
  })
  return <p className="text-sm text-soft">{text}</p>
}

/** Where the reader is in the chapter. Dragging it moves there. */
export function ChapterProgress({ engine }: { engine: ReaderEngine }) {
  const index = useEngine(engine, (e) => e.getState().index)
  const chapter = useEngine(engine, (e) => e.getState().chapter)
  const left = useEngine(engine, (e) => time(e.times().chapterLeft))
  const start = engine.book.chapters[chapter]!.start
  const end = engine.chapterEnd(chapter)
  const percent = index + 1 >= end ? 100 : Math.floor(((index - start) / Math.max(1, end - start)) * 100)
  return (
    <>
      <input
        type="range"
        aria-label={strings.reader.position}
        className="h-11 w-full"
        min={start}
        max={Math.max(start, end - 1)}
        value={index}
        onChange={(event) => engine.seek(Number(event.target.value))}
      />
      <p className="-mt-1.5 flex justify-between text-[13px] text-soft">
        <span>{strings.reader.chapterPercent(percent)}</span>
        <span>{strings.reader.chapterLeft(left)}</span>
      </p>
    </>
  )
}

/** How much of the whole book is behind; appears for a moment after touching the word. */
export function BookPercent({ engine }: { engine: ReaderEngine }) {
  const percent = useEngine(engine, (e) => {
    const next = e.getState().index + 1
    const { length } = e.book.words
    return next >= length ? 100 : Math.floor((next / length) * 100)
  })
  return (
    <p className="peek pointer-events-none absolute inset-x-0 bottom-3 text-center text-[15px] font-semibold text-soft">
      {strings.reader.bookPercent(percent)}
    </p>
  )
}
