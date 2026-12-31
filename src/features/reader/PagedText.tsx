import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../components/Icon'
import { iconButton } from '../../components/styles'
import { chapterBlocks, wordRange, type Block } from '../../core/blocks'
import type { ReaderEngine } from '../../core/engine'
import { follow, openSpread, wordBehind, type Spread } from '../../core/spread'
import { useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { Blocks, LiveText, type TextProps } from './BookText'
import { textRange } from './places'
import { useEngine } from './useEngine'
import { useHighlights } from './useHighlights'

/** More words than two pages can hold on any screen. */
const PLENTY = 2400
/** Two columns; the space between them is twice the margin, so the spine is exactly in the middle. */
const PAGES =
  'columns-2 gap-28 px-14 py-7 [column-fill:auto] orphans-1 widows-1 [font-size:clamp(18px,1.45vw,30px)] leading-[1.55]'

/** The text as an open book: when both pages have been read, the leaf turns. */
export function PagedText({ engine, bookId, className, onPick }: TextProps) {
  const { book } = engine
  const index = useEngine(engine, (e) => e.getState().index)
  const font = useUserData((data) => data.settings.font)
  const [spread, setSpread] = useState(() => openSpread(book, index))
  const box = useRef<HTMLDivElement>(null)

  const here = follow(spread, index, book)
  if (here !== spread)
    setSpread(matchMedia('(prefers-reduced-motion: reduce)').matches ? { ...here, leaving: null } : here)

  const { from, leaving } = spread
  const blocks = useMemo(() => blocksFrom(engine, from), [engine, from])

  // Finds which word no longer fits. The observer calls once at the start, before anything is seen.
  useEffect(() => {
    const view = box.current!
    const measure = () => {
      const to = firstOutside(view, blocks)
      setSpread((old) => {
        if (old.from !== from || old.to === to) return old
        const full = !book.chapters.some((chapter) => chapter.start === to) && to < book.words.length
        return { ...old, to, size: full ? to - from : old.size }
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(view)
    document.fonts.addEventListener('loadingdone', measure)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', measure)
    }
  }, [book, blocks, from, font])

  const next = spread.to !== null && spread.to < book.words.length ? spread.to : null
  const previous = wordBehind(spread, book)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if ((event.target as Element).closest?.('input, textarea, select, dialog')) return
      const target = event.key === 'ArrowRight' ? next : event.key === 'ArrowLeft' ? previous : null
      if (target === null) return
      event.preventDefault()
      engine.seek(target)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [engine, next, previous])

  return (
    <div className={`relative isolate overflow-clip ${className}`}>
      <LiveText
        key={from}
        engine={engine}
        bookId={bookId}
        onPick={onPick}
        blocks={blocks}
        box={box}
        className={`size-full overflow-clip ${PAGES}`}
      />
      <Spine />
      {leaving && (
        <Turn
          key={`${leaving.from}-${from}`}
          engine={engine}
          bookId={bookId}
          leaving={leaving}
          arriving={blocks}
          onEnd={() => setSpread((old) => ({ ...old, leaving: null }))}
        />
      )}
      <PageButton side="left" target={previous} engine={engine} />
      <PageButton side="right" target={next} engine={engine} />
    </div>
  )
}

function PageButton({ side, target, engine }: { side: 'left' | 'right'; target: number | null; engine: ReaderEngine }) {
  if (target === null) return null
  const back = side === 'left'
  return (
    <button
      type="button"
      aria-label={back ? strings.reader.previousPages : strings.reader.nextPages}
      className={`${iconButton} absolute top-1/2 -translate-y-1/2 text-soft opacity-60 hover:opacity-100 ${back ? 'left-1' : 'right-1'}`}
      onClick={() => engine.seek(target)}
    >
      <Icon name={back ? 'back' : 'next'} size={20} />
    </button>
  )
}

const Spine = () => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-y-0 left-1/2 w-20 -translate-x-1/2 bg-linear-to-r from-transparent via-black/25 to-transparent"
  />
)

interface TurnProps {
  engine: ReaderEngine
  bookId: string
  leaving: NonNullable<Spread['leaving']>
  arriving: Block[]
  onEnd: () => void
}

/**
 * Lies over the new pages. One old page stays still until the leaf covers it; the leaf has the other
 * old page in front and a new one behind.
 */
function Turn({ engine, bookId, leaving, arriving, onEnd }: TurnProps) {
  const { from, to, forward } = leaving
  const index = useEngine(engine, (e) => e.getState().index)
  const highlights = useHighlights(bookId)
  const old = useMemo(() => chapterBlocks(engine.book, from, to), [engine, from, to])
  const draw = (blocks: Block[], current: number) => (
    <Blocks blocks={blocks} fmt={engine.book.fmt} highlights={highlights} current={current} />
  )
  const [still, moving] = forward ? (['left', 'right'] as const) : (['right', 'left'] as const)
  return (
    <div aria-hidden data-testid="turning" className="pointer-events-none absolute inset-0 font-book">
      <Half side={still} className={`w-1/2 ${SIDE[still]}`}>
        {draw(old, -1)}
      </Half>
      <div
        className={`absolute inset-y-0 w-1/2 transform-3d ${SIDE[moving]} ${forward ? 'turn-next' : 'turn-back'}`}
        onAnimationEnd={(event) => event.target === event.currentTarget && onEnd()}
      >
        <Half side={moving} className="turn-front w-full">
          {draw(old, -1)}
        </Half>
        <Half side={still} className="turn-behind w-full">
          {draw(arriving, index)}
        </Half>
      </div>
    </div>
  )
}

const SIDE = { left: 'left-0', right: 'left-1/2' }

/** One page of two: the whole spread is laid out, and half of it is seen. */
function Half({ side, className, children }: { side: 'left' | 'right'; className: string; children: ReactNode }) {
  return (
    <div className={`absolute inset-y-0 overflow-clip bg-(--paper) ${className}`}>
      <div className={`absolute inset-y-0 w-[200%] ${side === 'left' ? 'left-0' : 'right-0'} ${PAGES}`}>{children}</div>
      <div
        className={`absolute inset-y-0 w-10 from-transparent to-black/25 ${side === 'left' ? 'right-0 bg-linear-to-r' : 'left-0 bg-linear-to-l'}`}
      />
      <div className={`turn-shade absolute inset-0 from-black/10 to-black/45 ${side === 'left' ? 'bg-linear-to-r' : 'bg-linear-to-l'}`} />
    </div>
  )
}

/** The words that follow, up to the end of their chapter. */
function blocksFrom(engine: ReaderEngine, from: number): Block[] {
  const next = engine.book.chapters.find((chapter) => chapter.start > from)?.start ?? engine.book.words.length
  return chapterBlocks(engine.book, from, Math.min(next, from + PLENTY))
}

/** First word drawn past the second page. Always moves on by at least one word. */
function firstOutside(view: HTMLElement, blocks: Block[]): number {
  const { right } = view.getBoundingClientRect()
  const outside = (word: number) => {
    const n = blocks.findLastIndex((block) => block.start <= word)
    const range = textRange(view.children[n] as HTMLElement, ...wordRange(blocks[n]!, word))
    return (range.getClientRects()[0]?.left ?? 0) >= right
  }
  let low = blocks[0]!.start + 1
  let high = blocks.at(-1)!.end
  while (low < high) {
    const middle = (low + high) >> 1
    if (outside(middle)) high = middle
    else low = middle + 1
  }
  return low
}
