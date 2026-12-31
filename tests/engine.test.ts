import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { BookText } from '../src/core/book'
import { ReaderEngine } from '../src/core/engine'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const pace = { wpm: 300, gap: 0 } // 200 ms per word
const book = (size: number, starts = [0]): BookText => ({
  words: Array.from({ length: size }, () => 'word'),
  chapters: starts.map((start, n) => ({ title: `${n}`, start })),
  brk: {},
  fmt: {},
})

test('plays, pauses and resumes', () => {
  const engine = new ReaderEngine(book(10), pace)
  engine.play()
  vi.advanceTimersByTime(650)
  expect(engine.getState()).toEqual({ index: 3, chapter: 0, playing: true })
  engine.toggle()
  vi.advanceTimersByTime(5000)
  expect(engine.getState()).toMatchObject({ index: 3, playing: false })
  engine.toggle()
  vi.advanceTimersByTime(200)
  expect(engine.getState().index).toBe(4)
})

test('pressing play twice does not double the speed', () => {
  const engine = new ReaderEngine(book(10), pace)
  engine.play()
  engine.play()
  vi.advanceTimersByTime(400)
  expect(engine.getState().index).toBe(2)
})

test('stops at the end of a chapter and continues with the next', () => {
  const engine = new ReaderEngine(book(6, [0, 3]), pace)
  engine.play()
  vi.advanceTimersByTime(5000)
  expect(engine.getState()).toEqual({ index: 2, chapter: 0, playing: false })
  engine.play()
  expect(engine.getState()).toEqual({ index: 3, chapter: 1, playing: true })
})

test('reports the end of the book once, after the last word was shown', () => {
  const onFinish = vi.fn()
  const engine = new ReaderEngine(book(3), pace, 0, { onFinish })
  engine.play()
  vi.advanceTimersByTime(599)
  expect(onFinish).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  engine.play()
  vi.advanceTimersByTime(5000)
  expect(onFinish).toHaveBeenCalledTimes(1)
  expect(engine.getState()).toMatchObject({ index: 2, playing: false })
})

test('changing the speed keeps playing', () => {
  const engine = new ReaderEngine(book(50), pace)
  engine.play()
  vi.advanceTimersByTime(200)
  engine.setPace({ wpm: 600, gap: 0 })
  vi.advanceTimersByTime(200) // the word on screen keeps its time
  expect(engine.getState()).toMatchObject({ index: 2, playing: true })
  vi.advanceTimersByTime(1000)
  expect(engine.getState().index).toBe(12)
})

test('jumps stop the reading and stay inside the book', () => {
  const engine = new ReaderEngine(book(10, [0, 4]), pace)
  engine.play()
  engine.seek(5)
  vi.advanceTimersByTime(5000)
  expect(engine.getState()).toEqual({ index: 5, chapter: 1, playing: false })
  engine.seek(99)
  expect(engine.getState().index).toBe(9)
  engine.seek(-5)
  expect(engine.getState().index).toBe(0)
  engine.goToChapter(1)
  expect(engine.getState()).toMatchObject({ index: 4, chapter: 1 })
  engine.goToChapter(7)
  expect(engine.getState().index).toBe(4)
})

test('a saved position outside the book is corrected', () => {
  expect(new ReaderEngine(book(5), pace, 80).getState().index).toBe(4)
  expect(new ReaderEngine(book(5), pace, NaN).getState().index).toBe(0)
})

test('saves the position while playing, on pause and on jumps', () => {
  const onPosition = vi.fn()
  const engine = new ReaderEngine(book(100), pace, 0, { onPosition })
  engine.play()
  vi.advanceTimersByTime(200 * 45)
  engine.pause()
  engine.seek(7)
  expect(onPosition.mock.calls.flat()).toEqual([20, 40, 45, 7])
})

test('late timers do not slow the reading down', () => {
  // Browsers fire timers a little late. Waiting 200 ms from each late word would lose 7 of 100.
  const setTimer = globalThis.setTimeout
  vi.spyOn(globalThis, 'setTimeout').mockImplementation(((run: () => void, ms = 0) =>
    setTimer(run, ms + 15)) as typeof setTimeout)
  const engine = new ReaderEngine(book(200), pace)
  engine.play()
  vi.advanceTimersByTime(200 * 100)
  expect(engine.getState().index).toBeGreaterThanOrEqual(99)
})

test('after a long freeze it does not rush through the missed words', () => {
  const engine = new ReaderEngine(book(100), pace)
  let frozen = 0
  const real = performance.now.bind(performance)
  vi.spyOn(performance, 'now').mockImplementation(() => real() + frozen)
  engine.play()
  frozen = 10_000
  vi.advanceTimersByTime(200)
  vi.advanceTimersByTime(1000)
  expect(engine.getState().index).toBeLessThanOrEqual(7)
})

test('pausing as soon as it starts really pauses', () => {
  const engine = new ReaderEngine(book(10), pace)
  engine.subscribe(() => engine.pause())
  engine.play()
  vi.advanceTimersByTime(5000)
  expect(engine.getState()).toMatchObject({ index: 0, playing: false })
})

test('listeners can pause, and can unsubscribe', () => {
  const engine = new ReaderEngine(book(10), pace)
  const stop = engine.subscribe(() => engine.getState().index === 2 && engine.pause())
  engine.play()
  vi.advanceTimersByTime(5000)
  expect(engine.getState()).toMatchObject({ index: 2, playing: false })
  stop()
  engine.play()
  vi.advanceTimersByTime(5000)
  expect(engine.getState().index).toBe(9)
})

test('times left follow the position and the speed', () => {
  const engine = new ReaderEngine(book(10, [0, 4]), pace, 1)
  expect(engine.times()).toEqual({ chapterLeft: 600, chapterTotal: 800, bookLeft: 1800, bookTotal: 2000 })
  engine.setPace({ wpm: 600, gap: 0 })
  expect(engine.times().bookLeft).toBe(900)
})
