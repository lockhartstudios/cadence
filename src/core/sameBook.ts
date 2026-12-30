/**
 * Two readings of one book can group punctuation differently, so word indexes do not match but
 * the letters do. These functions compare books and translate positions between them.
 */
const SAME_BOOK = 0.9

/** Share of words two books have in common, ignoring order: 1 is all of them. */
function overlap(a: string[], b: string[]): number {
  const left = new Map<string, number>()
  for (const word of a) left.set(word, (left.get(word) ?? 0) + 1)
  let shared = 0
  for (const word of b) {
    const n = left.get(word) ?? 0
    if (n) {
      shared++
      left.set(word, n - 1)
    }
  }
  return shared / Math.max(a.length, b.length, 1)
}

export const isSameBook = (a: string[], b: string[]) => overlap(a, b) >= SAME_BOOK

/** Translates a word index by its share of the book. */
export const proportional = (oldCount: number, newCount: number) => (index: number) =>
  Math.max(0, Math.min(newCount - 1, Math.round((index * newCount) / Math.max(1, oldCount))))

/** Translates a word index exactly when the letters are equal, or by proportion if not. */
export function indexTranslator(from: string[], to: string[]): (index: number) => number {
  if (from.join('') !== to.join('')) return proportional(from.length, to.length)
  const starts = (words: string[]) => {
    let at = 0
    return words.map((word) => (at += word.length) - word.length)
  }
  const oldStarts = starts(from)
  const newStarts = starts(to)
  return (index) => {
    const at = oldStarts[Math.max(0, Math.min(index, from.length - 1))] ?? 0
    // Last new word that starts at or before the same letter.
    let low = 0
    let high = newStarts.length - 1
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if (newStarts[middle]! <= at) low = middle
      else high = middle - 1
    }
    return low
  }
}
