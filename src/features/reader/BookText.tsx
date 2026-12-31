import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type RefObject,
} from 'react'
import { BOLD, ITALIC } from '../../core/book'
import type { Highlight } from '../../core/bookState'
import { blockRuns, chapterBlocks, type Block } from '../../core/blocks'
import type { ReaderEngine } from '../../core/engine'
import { highlightAt, setHighlight } from '../../core/highlights'
import { updateBookState, getBookState } from '../../storage/userData'
import { strings } from '../../strings'
import { HighlightBar } from '../highlights/HighlightBar'
import { highlightStyle } from '../highlights/colors'
import { rangesOf, wordAtPoint, wordsInRange } from './places'
import { useEngine } from './useEngine'
import { useHighlights } from './useHighlights'

/** Pressing this long stops the reading, so the text holds still while selecting. */
const HOLD = 200
/** Name used by ::highlight() in index.css. */
const PICKED = 'picked'

interface Picked {
  from: number
  to: number
  /** Where the bar goes. */
  top: number
  bottom: number
}

export interface TextProps {
  engine: ReaderEngine
  bookId: string
  className: string
  /** A word was tapped. */
  onPick: (word: number) => void
}

/** The text of the current chapter, which scrolls to follow the reading. */
export function BookText({ className, ...props }: TextProps) {
  const { engine } = props
  const chapter = useEngine(engine, (e) => e.getState().chapter)
  const index = useEngine(engine, (e) => e.getState().index)
  const blocks = useMemo(
    () => chapterBlocks(engine.book, engine.book.chapters[chapter]!.start, engine.chapterEnd(chapter)),
    [engine, chapter],
  )
  const box = useRef<HTMLDivElement>(null)

  // Keeps the current word in the middle part of the box.
  useLayoutEffect(() => {
    const view = box.current!
    const word = view.querySelector('[data-current]')
    if (!word) return
    const top = word.getBoundingClientRect().top - view.getBoundingClientRect().top
    const height = view.clientHeight
    if (top < height * 0.15 || top > height * 0.65) view.scrollTop += top - height / 3
  }, [index, blocks])

  return (
    <LiveText
      {...props}
      blocks={blocks}
      box={box}
      className={`overflow-auto overscroll-contain p-4 pb-14 [&>*]:[contain-intrinsic-size:auto_6rem] [&>*]:[content-visibility:auto] ${className}`}
    />
  )
}

interface LiveProps extends TextProps {
  blocks: Block[]
  box: RefObject<HTMLDivElement | null>
}

/**
 * Text that can be tapped, selected and highlighted. Words are not separate elements: a chapter can
 * have tens of thousands. Taps and selections are translated from characters to words instead.
 */
export function LiveText({ engine, bookId, className, onPick, blocks, box }: LiveProps) {
  const index = useEngine(engine, (e) => e.getState().index)
  const highlights = useHighlights(bookId)
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [picked, setPicked] = useState<Picked | null>(null)

  useEffect(() => {
    const onSelection = () => {
      const selection = getSelection()
      if (!selection?.rangeCount || selection.isCollapsed) return
      const range = selection.getRangeAt(0)
      const words = wordsInRange(box.current!, blocks, range)
      if (!words) return
      engine.pause()
      const { top, bottom } = range.getBoundingClientRect()
      setPicked({ ...words, top, bottom })
    }
    const onOutside = (event: PointerEvent) => {
      const target = event.target as Element
      if (!box.current!.contains(target) && !target.closest('[data-highlight-bar]')) clear()
    }
    document.addEventListener('selectionchange', onSelection)
    document.addEventListener('pointerdown', onOutside)
    return () => {
      document.removeEventListener('selectionchange', onSelection)
      document.removeEventListener('pointerdown', onOutside)
    }
  }, [engine, blocks, box])

  // Marks whole words over the browser's own selection, without touching the text elements.
  useEffect(() => {
    if (!picked || !('highlights' in CSS)) return
    const ranges = rangesOf(box.current!, blocks, picked.from, picked.to)
    CSS.highlights.set(PICKED, new window.Highlight(...ranges))
    return () => void CSS.highlights.delete(PICKED)
  }, [picked, blocks, highlights, box])

  useEffect(() => () => clearTimeout(hold.current), [])

  function clear() {
    getSelection()?.removeAllRanges()
    setPicked(null)
  }

  function onTap(event: MouseEvent) {
    if (!getSelection()?.isCollapsed) return
    const hit = wordAtPoint(blocks, event)
    if (!hit) return clear()
    const highlight = highlightAt(highlights, hit.word)
    if (!highlight) {
      clear()
      onPick(hit.word)
      return
    }
    engine.pause()
    setPicked({ from: highlight.from, to: highlight.to, top: hit.rect.top, bottom: hit.rect.bottom })
  }

  return (
    <>
      <div
        ref={box}
        role="region"
        aria-label={strings.reader.text}
        tabIndex={0}
        className={`font-book select-text ${className}`}
        onClick={onTap}
        onPointerDown={() => {
          clearTimeout(hold.current)
          hold.current = setTimeout(() => engine.pause(), HOLD)
        }}
        onPointerUp={() => clearTimeout(hold.current)}
        onPointerCancel={() => clearTimeout(hold.current)}
      >
        <Blocks blocks={blocks} fmt={engine.book.fmt} highlights={highlights} current={index} live />
      </div>
      {picked && (
        <HighlightBar
          top={picked.top}
          bottom={picked.bottom}
          onChoose={(color) => {
            const list = getBookState(bookId).highlights
            updateBookState(bookId, {
              highlights: setHighlight(list, picked.from, picked.to, color, Date.now()),
            })
            clear()
          }}
        />
      )}
    </>
  )
}

interface BlocksProps {
  blocks: Block[]
  fmt: Record<number, number>
  highlights: Highlight[]
  /** The word being read, if it is here. */
  current: number
  /** False for the copies seen while a page turns: nothing can be looked up in them. */
  live?: boolean
}

export const Blocks = ({ blocks, fmt, highlights, current, live = false }: BlocksProps) =>
  blocks.map((block, n) => (
    <BlockText
      key={block.start}
      block={block}
      position={live ? n : undefined}
      fmt={fmt}
      highlights={highlights.filter((h) => h.to >= block.start && h.from < block.end)}
      current={current >= block.start && current < block.end ? current : -1}
    />
  ))

const KIND: Record<Block['kind'], string> = {
  heading: 'break-after-avoid my-[0.6em] text-center text-[1.17em] font-bold',
  line: 'mb-[0.3em]',
  paragraph: 'mb-[0.8em]',
}

interface BlockProps {
  block: Block
  position: number | undefined
  fmt: Record<number, number>
  highlights: Highlight[]
  current: number
}

/** Redrawn only when something inside this paragraph changes. */
const BlockText = memo(
  function BlockText({ block, position, fmt, highlights, current }: BlockProps) {
    const Tag = block.kind === 'heading' ? 'h3' : block.kind === 'line' ? 'div' : 'p'
    return (
      <Tag
        data-block={position}
        className={`${KIND[block.kind]} ${block.kind === 'paragraph' && !block.continued ? 'indent-[1.2em]' : ''}`}
      >
        {blockRuns(block, fmt, highlights, current).map((run, n) => {
          const style: CSSProperties = {
            ...(run.format & ITALIC && { fontStyle: 'italic' }),
            ...(run.format & BOLD && { fontWeight: 600 }),
            ...(run.highlight && highlightStyle(run.highlight.color)),
          }
          return (
            <span
              key={n}
              style={run.current ? { ...style, background: undefined } : style}
              className={run.current ? 'rounded-[4px] bg-accent text-on-accent' : undefined}
              {...(run.current && position !== undefined && { 'data-current': true })}
              {...(run.highlight && position !== undefined && { 'data-highlight': run.highlight.color })}
            >
              {run.text}
            </span>
          )
        })}
      </Tag>
    )
  },
  (a, b) =>
    a.block === b.block &&
    a.current === b.current &&
    a.highlights.length === b.highlights.length &&
    a.highlights.every((h, n) => h === b.highlights[n]),
)
