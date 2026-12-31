import type { BookState } from '../../core/bookState'
import { strings } from '../../strings'

/** 0 if it was never read; 100 only when finished. */
export function percentRead({ finished, position }: BookState, wordCount: number): number {
  if (finished) return 100
  return position ? Math.max(1, Math.min(99, Math.floor((position / wordCount) * 100))) : 0
}

export function statusText(state: BookState, wordCount: number): string {
  const percent = percentRead(state, wordCount)
  if (state.finished) return strings.library.finished
  return percent ? strings.library.percentRead(percent) : strings.library.notStarted
}

/** Reading time without opening the book, so a little less exact than in the reader. */
export const readingTime = (words: number, wpm: number): string => strings.duration(Math.round(words / wpm))
