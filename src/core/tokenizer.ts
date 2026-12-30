/**
 * Splits on spaces and after em dashes ("clock—slowly" is two words).
 * Punctuation never stands alone: a dash that opens Spanish dialogue stays with the word
 * after it ("—¿Sale"), and punctuation after a dash stays with the word before ("ella—,").
 */
const WORD = /(?:(?<!\S)—)?[^\s—]+(?:—(?:[,.;:!?…)\]”’»"']+(?=[\s—]|$))?)?|—/g

export interface Tokens {
  words: string[]
  /** Character offset of each word in the source text. */
  starts: number[]
}

export function tokenize(text: string): Tokens {
  const words: string[] = []
  const starts: number[] = []
  for (const match of text.matchAll(WORD)) {
    words.push(match[0])
    starts.push(match.index)
  }
  return { words, starts }
}

/** Turns "...", ". . ." and "…" into one "…" attached to the right word. */
function joinEllipses(text: string): string {
  return text.replace(
    /(\s*)((?:\.[ \u00a0\u2009\u202f]?){2,}\.|\u2026)(?=(\s*)(\S?))/g,
    (_match, before: string, _dots: string, space: string, next: string, at: number, all: string) => {
      const previous = all[at - 1] ?? ''
      const afterOpening =
        /[\u201c\u2018([]/.test(previous) || (previous === '"' && /^\s?$/.test(all[at - 2] ?? ''))
      if (!before && afterOpening) return '…'
      if (before && /\p{Ll}/u.test(next)) return ' …' + (space ? '' : ' ')
      return '…' + (!space && /[\p{L}\p{N}]/u.test(next) ? ' ' : '')
    },
  )
}

const CITATION = String.raw`\[\d{1,3}(?:\s*[,\u2013-]\s*\d{1,3})*\]`
const CITATION_BEFORE_PUNCTUATION = new RegExp(String.raw`\s*${CITATION}(?=[,.;:!?)\]”’»])`, 'g')
const ANY_CITATION = new RegExp(CITATION, 'g')

/** Joins ellipses and removes numeric citations such as "[12]" or "[3, 4]". */
export function cleanText(text: string): string {
  return (
    joinEllipses(text)
      // Before punctuation the space goes too, or "survey [12]," would leave a lone comma.
      .replace(CITATION_BEFORE_PUNCTUATION, '')
      .replace(ANY_CITATION, '')
  )
}
