import type { Highlight, HighlightColor } from './bookState'

/** Colours words `from` to `to`, cutting whatever was there. Without a colour, it only clears. */
export function setHighlight(
  list: Highlight[],
  from: number,
  to: number,
  color: HighlightColor | null,
  at: number,
): Highlight[] {
  const result: Highlight[] = []
  for (const h of list) {
    if (h.to < from || h.from > to) {
      result.push(h)
      continue
    }
    if (h.from < from) result.push({ ...h, to: from - 1 })
    if (h.to > to) result.push({ ...h, from: to + 1 })
  }
  if (color) result.push({ from, to, color, at })
  return result.sort((a, b) => a.from - b.from)
}

export const highlightAt = (list: Highlight[], word: number) =>
  list.find((h) => word >= h.from && word <= h.to)
