import type { MouseEvent } from 'react'
import { wordAtOffset, wordRange, type Block } from '../../core/blocks'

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
export function wordsInRange(box: HTMLElement, blocks: Block[], range: Range): { from: number; to: number } | null {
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
export function rangesOf(box: HTMLElement, blocks: Block[], from: number, to: number): Range[] {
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

export function textRange(element: HTMLElement, start: number, end: number): Range {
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
export function wordAtPoint(blocks: Block[], { clientX: x, clientY: y }: MouseEvent) {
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
