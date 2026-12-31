import { expect, test } from 'vitest'
import { dayKey } from '../src/core/days'
import { daysOf, minutesIn, paceOf, perDay } from '../src/core/goals'

const thursday = new Date(2026, 11, 31, 23)
const ends = (dates: Date[]) => [dayKey(dates[0]!), dayKey(dates.at(-1)!), dates.length]

test('weeks, months and years, also past ones and across a new year', () => {
  expect(ends(daysOf('week', thursday))).toEqual(['2026-12-28', '2027-01-03', 7])
  expect(ends(daysOf('week', thursday, 1))).toEqual(['2026-12-21', '2026-12-27', 7])
  expect(ends(daysOf('month', thursday, 10))).toEqual(['2026-02-01', '2026-02-28', 28])
  expect(ends(daysOf('month', thursday, 12))).toEqual(['2025-12-01', '2025-12-31', 31])
  expect(ends(daysOf('year', thursday, 2))).toEqual(['2024-01-01', '2024-12-31', 366])
})

test('adds seconds before rounding, so short sessions are not lost', () => {
  const days = { '2026-12-28': 50, '2026-12-29': 50, '2026-12-30': 30, '2026-12-20': 6000 }
  expect(minutesIn(days, daysOf('week', thursday))).toBe(2)
})

test('the pace compares with the days already gone, not with today', () => {
  const week = daysOf('week', thursday) // three days gone of seven
  expect(paceOf(140, 140, week, thursday)).toBe('reached')
  expect(paceOf(60, 140, week, thursday)).toBe('onTrack')
  expect(paceOf(59, 140, week, thursday)).toBe('behind')
  expect(paceOf(0, 20, [thursday], thursday)).toBe('onTrack')
  expect(perDay(60, 140, week, thursday)).toBe(20)
})
