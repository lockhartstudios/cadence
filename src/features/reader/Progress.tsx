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

/** Moves inside the chapter. */
export function PositionSlider({ engine }: { engine: ReaderEngine }) {
  const index = useEngine(engine, (e) => e.getState().index)
  const chapter = useEngine(engine, (e) => e.getState().chapter)
  const start = engine.book.chapters[chapter]!.start
  return (
    <input
      type="range"
      aria-label={strings.reader.position}
      className="my-2 w-full"
      min={start}
      max={Math.max(start, engine.chapterEnd(chapter) - 1)}
      value={index}
      onChange={(event) => engine.seek(Number(event.target.value))}
    />
  )
}

/** Shown at the bottom while reading in full screen. */
export function ChapterProgress({ engine }: { engine: ReaderEngine }) {
  const percent = useEngine(engine, (e) => {
    const { index, chapter } = e.getState()
    const start = e.book.chapters[chapter]!.start
    const end = e.chapterEnd(chapter)
    return index + 1 >= end ? 100 : Math.floor(((index - start) / Math.max(1, end - start)) * 100)
  })
  const times = useEngine(engine, (e) => {
    const { chapterLeft, chapterTotal } = e.times()
    return strings.reader.chapterProgress(percent, time(chapterLeft), time(chapterTotal))
  })
  return (
    <div className="text-center text-sm text-soft">
      <progress max={100} value={percent} aria-label={strings.reader.progress} className="h-2 w-full" />
      <p>{times}</p>
    </div>
  )
}
