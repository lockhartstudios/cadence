export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink', 'purple', 'underline'] as const
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]

export interface Highlight {
  /** First and last word, both included. */
  from: number
  to: number
  color: HighlightColor
  /** When it was made; 0 if unknown. */
  at: number
}

/** What the reader did with a book. */
export interface BookState {
  position: number
  /** Title of the current chapter, to show it without loading the book. */
  chapter: string
  /** Last time it was read; 0 if never. */
  openedAt: number
  finished: boolean
  /** Sorted, without overlaps. */
  highlights: Highlight[]
}

export const NEW_BOOK_STATE: BookState = {
  position: 0,
  chapter: '',
  openedAt: 0,
  finished: false,
  highlights: [],
}

const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0

/** Accepts anything (old data, an edited backup) and returns a state that works. */
export function cleanBookState(value: unknown): BookState {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof BookState, unknown>>
  const highlights = (Array.isArray(raw.highlights) ? raw.highlights : [])
    .filter((h) => h && typeof h === 'object')
    .map((h): Highlight => ({
      from: count(h.from),
      to: count(h.to),
      color: HIGHLIGHT_COLORS.find((color) => color === h.color) ?? 'yellow',
      at: count(h.at),
    }))
  return {
    position: count(raw.position),
    chapter: typeof raw.chapter === 'string' ? raw.chapter : '',
    openedAt: count(raw.openedAt),
    finished: raw.finished === true,
    highlights: withoutOverlaps(highlights),
  }
}

/** Sorted highlights; when two overlap, the one listed first stays. */
export function withoutOverlaps(highlights: Highlight[]): Highlight[] {
  const kept: Highlight[] = []
  for (const h of highlights) {
    if (h.to >= h.from && !kept.some((k) => h.from <= k.to && h.to >= k.from)) kept.push(h)
  }
  return kept.sort((a, b) => a.from - b.from)
}

/** Moves position and highlights to another version of the same book. */
export function moveBookState(state: BookState, newIndex: (index: number) => number): BookState {
  return {
    ...state,
    position: newIndex(state.position),
    highlights: withoutOverlaps(
      state.highlights.map((h) => ({ ...h, from: newIndex(h.from), to: newIndex(h.to) })),
    ),
  }
}

/** Joins two states of one book: the latest position, and every highlight that fits. */
export function mergeBookStates(current: BookState, other: BookState): BookState {
  // A book that was only opened, still at the first word, never hides real progress. Without
  // dates to tell them apart, the one further ahead is the one in use.
  const started = Number(other.position > 0) - Number(current.position > 0)
  const newer = started || other.openedAt - current.openedAt || other.position - current.position
  const latest = newer > 0 ? other : current
  return {
    ...latest,
    finished: current.finished || other.finished,
    highlights: withoutOverlaps([...current.highlights, ...other.highlights]),
  }
}
