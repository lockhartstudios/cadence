import type { BookText } from './book'

export interface Pace {
  /** Words per minute. */
  wpm: number
  /** Extra milliseconds after each sentence. */
  gap: number
}

const DASH_PAUSE = 250
const SENTENCE_END = /[.!?…]["”’»)\]]*$/
const ABBREVIATION = /^["“‘«(¡¿—]*(Mr|Mrs|Ms|Dr|St|Sr|Sra|Srta|Dra|Ud|Uds)\.$/

/** What makes one word longer than a plain one, independent of the chosen speed. */
function beat(book: Pick<BookText, 'words' | 'brk'>, i: number) {
  const word = book.words[i]!
  if ((SENTENCE_END.test(word) && !ABBREVIATION.test(word)) || book.brk[i + 1])
    return { units: 1, sentence: 1, dash: 0 }
  if (/(—|–|--)[,;:]?$/.test(word) || /^[–—]/.test(book.words[i + 1] ?? ''))
    return { units: 1, sentence: 0, dash: 1 }
  if (/[,;:]$/.test(word)) return { units: 1.5, sentence: 0, dash: 0 }
  return { units: word.length > 9 ? 1.3 : 1, sentence: 0, dash: 0 }
}

/** Milliseconds that word `i` stays on screen. */
export function wordDelay(book: Pick<BookText, 'words' | 'brk'>, i: number, pace: Pace): number {
  const { units, sentence, dash } = beat(book, i)
  return (units * 60000) / pace.wpm + sentence * pace.gap + dash * DASH_PAUSE
}

/** Reads the book once, then answers "how long from a to b" instantly at any speed. */
export class Timeline {
  private readonly units: Float64Array
  private readonly sentences: Uint32Array
  private readonly dashes: Uint32Array

  constructor(book: Pick<BookText, 'words' | 'brk'>) {
    const size = book.words.length + 1
    this.units = new Float64Array(size)
    this.sentences = new Uint32Array(size)
    this.dashes = new Uint32Array(size)
    for (let i = 0; i < size - 1; i++) {
      const b = beat(book, i)
      this.units[i + 1] = this.units[i]! + b.units
      this.sentences[i + 1] = this.sentences[i]! + b.sentence
      this.dashes[i + 1] = this.dashes[i]! + b.dash
    }
  }

  /** Milliseconds to read words `from` (included) to `to` (excluded). */
  between(from: number, to: number, pace: Pace): number {
    const span = (sums: Float64Array | Uint32Array) => sums[to]! - sums[from]!
    return (
      (span(this.units) * 60000) / pace.wpm +
      span(this.sentences) * pace.gap +
      span(this.dashes) * DASH_PAUSE
    )
  }
}

/** Position of the red focus letter: a little left of the middle, skipping opening punctuation. */
export function focusIndex(word: string): number {
  const letters = word.replace(/[^\p{L}\p{N}]/gu, '').length
  const base = letters < 2 ? 0 : letters < 6 ? 1 : letters < 10 ? 2 : letters < 14 ? 3 : 4
  const opening = word.length - word.replace(/^[^\p{L}\p{N}]+/u, '').length
  return Math.min(base + opening, word.length - 1)
}
