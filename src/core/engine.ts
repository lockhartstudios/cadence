import type { BookText } from './book'
import { Timeline, wordDelay, type Pace } from './timing'

/** Saved every few words while playing, so closing the app loses very little. */
const SAVE_EVERY = 20
/** How late a word may be before the clock forgives it instead of rushing the next ones. */
const MAX_CATCH_UP = 100

export interface ReaderState {
  /** Current word. */
  index: number
  /** Position of the current chapter in `book.chapters`. */
  chapter: number
  playing: boolean
}

export interface ReaderEvents {
  /** The position should be saved. */
  onPosition?: (index: number) => void
  /** The last word of the book was read. */
  onFinish?: () => void
}

/**
 * Plays a book word by word. Knows nothing about React or the screen: use `subscribe` and
 * `getState` (they fit useSyncExternalStore). Call `pause` before discarding it.
 */
export class ReaderEngine {
  readonly book: BookText
  private readonly timeline: Timeline
  private readonly events: ReaderEvents
  private readonly listeners = new Set<() => void>()
  private pace: Pace
  private state: ReaderState
  private timer: ReturnType<typeof setTimeout> | undefined
  private due = 0

  constructor(book: BookText, pace: Pace, start = 0, events: ReaderEvents = {}) {
    if (!book.words.length) throw new Error('The book has no words')
    this.book = book
    this.pace = pace
    this.events = events
    this.timeline = new Timeline(book)
    const index = this.clamp(start)
    this.state = { index, chapter: this.chapterAt(index), playing: false }
  }

  getState = (): ReaderState => this.state

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Starts reading. At the end of a chapter it moves on to the next one. */
  play(): void {
    if (this.state.playing) return
    const { index, chapter } = this.state
    if (index + 1 >= this.chapterEnd(chapter)) {
      if (!this.book.chapters[chapter + 1]) return // nothing left to read
      this.moveTo(this.chapterEnd(chapter))
    }
    this.due = performance.now()
    this.update({ playing: true })
    if (this.state.playing) this.schedule() // a listener may have paused
  }

  pause(): void {
    if (!this.state.playing) return
    clearTimeout(this.timer)
    this.update({ playing: false })
    this.events.onPosition?.(this.state.index)
  }

  toggle(): void {
    if (this.state.playing) this.pause()
    else this.play()
  }

  /** Jumps to a word and stops there. */
  seek(index: number): void {
    clearTimeout(this.timer)
    this.moveTo(index, false)
    this.events.onPosition?.(this.state.index)
  }

  /** Moves to a word without changing whether it is playing. */
  jump(index: number): void {
    this.moveTo(index)
    this.events.onPosition?.(this.state.index)
    if (!this.state.playing) return
    this.due = performance.now()
    this.schedule()
  }

  goToChapter(chapter: number): void {
    const target = this.book.chapters[chapter]
    if (target) this.seek(target.start)
  }

  /** Applies from the next word on; does not interrupt the reading. */
  setPace(pace: Pace): void {
    this.pace = pace
    this.update({}) // times left change
  }

  /** Milliseconds left and in total, for the chapter and the book. */
  times() {
    const { index, chapter } = this.state
    const start = this.book.chapters[chapter]!.start
    const end = this.chapterEnd(chapter)
    const last = this.book.words.length
    return {
      chapterLeft: this.timeline.between(index, end, this.pace),
      chapterTotal: this.timeline.between(start, end, this.pace),
      bookLeft: this.timeline.between(index, last, this.pace),
      bookTotal: this.timeline.between(0, last, this.pace),
    }
  }

  /** Milliseconds a whole chapter takes. */
  chapterTime(chapter: number): number {
    return this.timeline.between(this.book.chapters[chapter]!.start, this.chapterEnd(chapter), this.pace)
  }

  /** First word after the chapter. */
  chapterEnd(chapter: number): number {
    return this.book.chapters[chapter + 1]?.start ?? this.book.words.length
  }

  private schedule(): void {
    clearTimeout(this.timer)
    // Counting from when the word was due, not from now, keeps the real speed exact.
    const base = Math.max(this.due, performance.now() - MAX_CATCH_UP)
    this.due = base + wordDelay(this.book, this.state.index, this.pace)
    this.timer = setTimeout(this.advance, Math.max(0, this.due - performance.now()))
  }

  private advance = (): void => {
    const next = this.state.index + 1
    if (next >= this.chapterEnd(this.state.chapter)) {
      this.pause()
      if (next >= this.book.words.length) this.events.onFinish?.()
      return
    }
    this.moveTo(next)
    if (next % SAVE_EVERY === 0) this.events.onPosition?.(next)
    if (this.state.playing) this.schedule()
  }

  private moveTo(target: number, playing = this.state.playing): void {
    const index = this.clamp(target)
    this.update({ index, chapter: this.chapterAt(index), playing })
  }

  private clamp(index: number): number {
    return Math.max(0, Math.min(Math.trunc(index) || 0, this.book.words.length - 1))
  }

  /** Last chapter that has started by this word. */
  private chapterAt(index: number): number {
    const next = this.book.chapters.findIndex((chapter) => chapter.start > index)
    return next === -1 ? this.book.chapters.length - 1 : Math.max(0, next - 1)
  }

  private update(change: Partial<ReaderState>): void {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((listener) => listener())
  }
}
