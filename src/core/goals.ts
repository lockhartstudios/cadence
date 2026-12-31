import { dayKey, weekOf, type Days } from './days'

/** A book read to the end. Kept apart from the book, so removing it does not undo the year. */
export interface Finished {
  id: string
  at: number
}

const yearOf = (at: number) => new Date(at).getFullYear()

/** A book counts once a year, however many times it is finished. */
export function addFinished(list: Finished[], more: Finished[]): Finished[] {
  const all = [...list]
  for (const one of more)
    if (!all.some(({ id, at }) => id === one.id && yearOf(at) === yearOf(one.at))) all.push(one)
  return all.sort((a, b) => a.at - b.at)
}

/** Forgets the last time a book was finished: it was marked by mistake. */
export function dropFinished(list: Finished[], id: string): Finished[] {
  const last = list.findLastIndex((one) => one.id === id)
  return list.filter((_, n) => n !== last)
}

export function cleanFinished(value: unknown): Finished[] {
  if (!Array.isArray(value)) return []
  const valid = (one: Partial<Finished> | null): one is Finished =>
    typeof one?.id === 'string' && typeof one.at === 'number' && one.at > 0 && one.at < 8.64e15
  return addFinished([], value.filter(valid).map(({ id, at }) => ({ id, at })))
}

export const finishedIn = (list: Finished[], year: number) => list.filter(({ at }) => yearOf(at) === year)

export const PERIODS = ['week', 'month', 'year'] as const
export type Period = (typeof PERIODS)[number]

/** Every day of the week, month or year that is `back` before the one of `today`. */
export function daysOf(period: Period, today: Date, back = 0): Date[] {
  const [year, month] = [today.getFullYear(), today.getMonth()]
  if (period === 'week') return weekOf(new Date(year, month, today.getDate() - 7 * back))
  const [from, to] =
    period === 'month'
      ? [new Date(year, month - back, 1), new Date(year, month - back + 1, 1)]
      : [new Date(year - back, 0, 1), new Date(year - back + 1, 0, 1)]
  const dates: Date[] = []
  for (let n = 1; ; n++) {
    const date = new Date(from.getFullYear(), from.getMonth(), n)
    if (date >= to) return dates
    dates.push(date)
  }
}

export const minutesIn = (days: Days, dates: Date[]): number =>
  Math.floor(dates.reduce((sum, date) => sum + (days[dayKey(date)] ?? 0), 0) / 60)

export type Pace = 'reached' | 'onTrack' | 'behind'

/** Compares with the part of the period already gone, without counting today: it is not over yet. */
export function paceOf(done: number, goal: number, dates: Date[], today: Date): Pace {
  if (done >= goal) return 'reached'
  const gone = dates.filter((date) => dayKey(date) < dayKey(today)).length
  return done >= Math.floor((goal * gone) / dates.length) ? 'onTrack' : 'behind'
}

/** Minutes a day, today included, to reach the goal in what is left. */
export function perDay(done: number, goal: number, dates: Date[], today: Date): number {
  const left = dates.filter((date) => dayKey(date) >= dayKey(today)).length
  return Math.ceil(Math.max(0, goal - done) / Math.max(1, left))
}
