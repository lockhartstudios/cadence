import { expect, test } from 'vitest'
import { focusIndex, Timeline, wordDelay } from '../src/core/timing'

const pace = { wpm: 300, gap: 400 } // 200 ms per plain word
const delays = (text: string, brk = {}) => {
  const words = text.split(' ')
  return words.map((_, i) => wordDelay({ words, brk }, i, pace))
}

test('pauses according to punctuation and length', () => {
  expect(delays('word word, end. next')).toEqual([200, 300, 600, 200])
  expect(delays('said.” «fin.» next')).toEqual([600, 600, 200])
  expect(delays('wait— ella—, extraordinary')).toEqual([450, 450, 260])
  expect(delays('dijo —Hola')).toEqual([450, 200])
})

test('abbreviations are not the end of a sentence', () => {
  expect(delays('Mr. “Mrs. Sr. Sra. Dra. x')).toEqual([200, 200, 200, 200, 200, 200])
})

test('a new block pauses even without punctuation', () => {
  expect(delays('Title Text', { 1: 'p' })).toEqual([600, 200])
})

test('the timeline matches the sum of word delays at any speed', () => {
  const words = 'One, two—three. Extraordinary Mr. Hale— waits… and then, stops.'.split(' ')
  const book = { words, brk: { 4: 'p' } }
  const timeline = new Timeline(book)
  for (const p of [pace, { wpm: 725, gap: 0 }, { wpm: 100, gap: 1200 }]) {
    const sum = words.slice(2, 8).reduce((ms, _, k) => ms + wordDelay(book, k + 2, p), 0)
    expect(timeline.between(2, 8, p)).toBeCloseTo(sum, 6)
  }
  expect(timeline.between(3, 3, pace)).toBe(0)
})

test.each([
  ['a', 0], ['word', 1], ['reading', 2], ['lighthouse', 3], ['counterrevolutionary', 4],
  ['“Hello', 2], ['—¿Sale', 3], ['…', 0], ['ñandú', 1],
])('focus letter of %j is at %i', (word, index) => expect(focusIndex(word)).toBe(index))
