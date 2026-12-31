import { Icon } from '../../components/Icon'
import { iconButton } from '../../components/styles'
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

/** Moves between chapters. Reading goes on if it was; the middle opens the whole list. */
export function ChapterNav({ engine, onList }: { engine: ReaderEngine; onList: () => void }) {
  const index = useEngine(engine, (e) => e.getState().index)
  const chapter = useEngine(engine, (e) => e.getState().chapter)
  const left = useEngine(engine, (e) => time(e.times().chapterLeft))
  const text = strings.reader
  const { chapters } = engine.book
  const start = chapters[chapter]!.start
  const end = engine.chapterEnd(chapter)
  const percent = index + 1 >= end ? 100 : Math.floor(((index - start) / Math.max(1, end - start)) * 100)
  const arrow = (to: number, icon: 'back' | 'next', label: string) => (
    <button
      type="button"
      aria-label={label}
      disabled={!chapters[to]}
      className={`${iconButton} bg-page disabled:opacity-30`}
      onClick={() => engine.jump(chapters[to]!.start)}
    >
      <Icon name={icon} size={20} />
    </button>
  )
  return (
    <div className="flex items-center gap-3 wide:w-85 [@media(max-height:460px)]:hidden">
      {chapters.length > 1 && arrow(chapter - 1, 'back', text.previousChapter)}
      <button type="button" className="min-h-11 min-w-0 flex-1 leading-tight" onClick={onList}>
        {chapters.length > 1 && (
          <span className="block truncate text-[15px] font-semibold">{text.chapterOf(chapter + 1, chapters.length)}</span>
        )}
        <span className="block truncate text-[13px] text-soft">{text.chapterLeft(percent, left)}</span>
      </button>
      {chapters.length > 1 && arrow(chapter + 1, 'next', text.nextChapter)}
    </div>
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
    <p className="peek pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-bg px-3 text-center text-[15px] font-semibold text-soft">
      {strings.reader.bookPercent(percent)}
    </p>
  )
}
