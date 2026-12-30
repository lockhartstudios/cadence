import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { BOLD, ITALIC } from '../../core/book'
import type { Highlight } from '../../core/bookState'
import { blockRuns, chapterBlocks, wordAtOffset, wordRange, type Block } from '../../core/blocks'
import type { ReaderEngine } from '../../core/engine'
import { highlightAt, setHighlight } from '../../core/highlights'
import { updateBookState, getBookState, useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { HighlightBar } from '../highlights/HighlightBar'
import { highlightStyle } from '../highlights/colors'
import { useEngine } from './useEngine'

/** Pressing this long stops the reading, so the text holds still while selecting. */
const HOLD = 200
const NO_HIGHLIGHTS: Highlight[] = []
/** Name used by ::highlight() in index.css. */
const PICKED = 'picked'

interface Picked {
  from: number
  to: number
  /** Where the bar goes. */
  top: number
  bottom: number
}

interface Props {
  engine: ReaderEngine
  bookId: string
  className: string
  /** A word was tapped. */
  onPick: (word: number) => void
}

/**
 * The text of the current chapter. Words are not separate elements: a chapter can have tens of
 * thousands. Taps and selections are translated from characters to words instead.
 */
export function BookText({ engine, bookId, className, onPick }: Props) {
  const chapter = useEngine(engine, (e) => e.getState().chapter)
  const index = useEngine(engine, (e) => e.getState().index)
  const highlights = useUserData((data) => data.books[bookId]?.highlights) ?? NO_HIGHLIGHTS
  const blocks = useMemo(
    () => chapterBlocks(engine.book, engine.book.chapters[chapter]!.start, engine.chapterEnd(chapter)),
    [engine, chapter],
  )
  const box = useRef<HTMLDivElement>(null)
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [picked, setPicked] = useState<Picked | null>(null)

  // It opens low on the page: without this, on a phone it would stay behind the navigation bar.
  useEffect(() => {
    box.current!.scrollIntoView({ block: 'nearest' })
  }, [])

  // Keeps the current word in the middle part of the box.
  useLayoutEffect(() => {
    const view = box.current!
    const word = view.querySelector('[data-current]')
    if (!word) return
    const top = word.getBoundingClientRect().top - view.getBoundingClientRect().top
    const height = view.clientHeight
    if (top < height * 0.15 || top > height * 0.65) view.scrollTop += top - height / 3
  }, [index, blocks])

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
  }, [engine, blocks])

  // Marks whole words over the browser's own selection, without touching the text elements.
  useEffect(() => {
    if (!picked || !('highlights' in CSS)) return
    const ranges = rangesOf(box.current!, blocks, picked.from, picked.to)
    CSS.highlights.set(PICKED, new window.Highlight(...ranges))
    return () => void CSS.highlights.delete(PICKED)
  }, [picked, blocks, highlights])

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
        className={`scroll-mb-24 overflow-auto rounded-md bg-page p-4 font-book select-text ${className}`}
        onClick={onTap}
        onPointerDown={() => {
          clearTimeout(hold.current)
          hold.current = setTimeout(() => engine.pause(), HOLD)
        }}
        onPointerUp={() => clearTimeout(hold.current)}
        onPointerCancel={() => clearTimeout(hold.current)}
      >
        {blocks.map((block, n) => {
          const inside = highlights.filter((h) => h.to >= block.start && h.from < block.end)
          return (
            <BlockText
              key={block.start}
              block={block}
              position={n}
              fmt={engine.book.fmt}
              highlights={inside}
              current={index >= block.start && index < block.end ? index : -1}
            />
          )
        })}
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

const KIND: Record<Block['kind'], string> = {
  heading: 'my-[0.6em] text-center text-[1.17em] font-bold',
  line: 'mb-[0.3em]',
  paragraph: 'mb-[0.8em] indent-[1.2em]',
}

interface BlockProps {
  block: Block
  position: number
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
        className={`[contain-intrinsic-size:auto_6rem] [content-visibility:auto] ${KIND[block.kind]}`}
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
              className={run.current ? 'bg-accent text-page' : undefined}
              {...(run.current && { 'data-current': true })}
              {...(run.highlight && { 'data-highlight': run.highlight.color })}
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

// From places on the screen to words, and back.

const blockOf = (node: Node) =>
  (node instanceof Element ? node : node.parentElement)?.closest<HTMLElement>('[data-block]') ?? null

/** Characters of the block before a point of the page. */
function offsetIn(element: HTMLElement, node: Node, offset: number): number {
  const before = document.createRange()
  before.selectNodeContents(element)
  before.setEnd(node, offset)
  return before.toString().length
}

/** First and last word touched by a selection, or null if it is outside the text. */
function wordsInRange(box: HTMLElement, blocks: Block[], range: Range): { from: number; to: number } | null {
  if (!range.intersectsNode(box)) return null
  let first = box.contains(range.startContainer) ? blockOf(range.startContainer) : null
  let last = box.contains(range.endContainer) ? blockOf(range.endContainer) : null
  const startsInside = !!first
  const endsInside = !!last
  if (!first || !last) {
    // The selection starts or ends between paragraphs, or outside the box.
    const touched = [...box.querySelectorAll<HTMLElement>('[data-block]')].filter((e) => range.intersectsNode(e))
    first ??= touched[0] ?? null
    last ??= touched.at(-1) ?? null
    if (!first || !last) return null
  }
  const firstBlock = blocks[Number(first.dataset.block)]!
  const lastBlock = blocks[Number(last.dataset.block)]!

  const start = startsInside ? offsetIn(first, range.startContainer, range.startOffset) : 0
  let from = wordAtOffset(firstBlock, start)
  if (start >= wordRange(firstBlock, from)[1]) from++ // it starts at the space after a word

  const end = endsInside ? offsetIn(last, range.endContainer, range.endOffset) : lastBlock.text.length
  const to = end === 0 ? lastBlock.start - 1 : wordAtOffset(lastBlock, end - 1)
  return to >= from ? { from, to } : null
}

/** Page ranges that cover some words, one per paragraph. */
function rangesOf(box: HTMLElement, blocks: Block[], from: number, to: number): Range[] {
  const ranges: Range[] = []
  blocks.forEach((block, n) => {
    if (block.end <= from || block.start > to) return
    const element = box.querySelector<HTMLElement>(`[data-block="${n}"]`)
    if (!element) return
    const [start] = wordRange(block, Math.max(from, block.start))
    const [, end] = wordRange(block, Math.min(to, block.end - 1))
    ranges.push(textRange(element, start, end))
  })
  return ranges
}

function textRange(element: HTMLElement, start: number, end: number): Range {
  const range = document.createRange()
  const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  let at = 0
  let started = false
  while (texts.nextNode()) {
    const node = texts.currentNode as Text
    if (!started && start < at + node.length) {
      range.setStart(node, start - at)
      started = true
    }
    if (end <= at + node.length) {
      range.setEnd(node, end - at)
      break
    }
    at += node.length
  }
  return range
}

function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  if (document.caretPositionFromPoint) {
    const caret = document.caretPositionFromPoint(x, y)
    return caret && { node: caret.offsetNode, offset: caret.offset }
  }
  const range = document.caretRangeFromPoint?.(x, y) // Safari
  return range ? { node: range.startContainer, offset: range.startOffset } : null
}

/** The word under a tap; null when it fell on an empty area. */
function wordAtPoint(blocks: Block[], { clientX: x, clientY: y }: MouseEvent) {
  const caret = caretAt(x, y)
  const element = caret && blockOf(caret.node)
  const block = element && blocks[Number(element.dataset.block)]
  if (!block) return null
  const near = wordAtOffset(block, offsetIn(element, caret.node, caret.offset))
  // The caret sits between letters, so the end of one word may really be the start of the next.
  for (const word of [near, near - 1, near + 1]) {
    if (word < block.start || word >= block.end) continue
    const slack = 4
    for (const rect of textRange(element, ...wordRange(block, word)).getClientRects()) {
      const inside =
        x >= rect.left - slack && x <= rect.right + slack && y >= rect.top - slack && y <= rect.bottom + slack
      if (inside) return { word, rect }
    }
  }
  return null
}
