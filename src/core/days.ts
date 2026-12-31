/** Seconds read each day, by local date: `{ "2026-12-31": 840 }`. */
export type Days = Record<string, number>

/** The reader's own date, not the one in Greenwich. */
export function dayKey(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

/** Accepts anything (old data, an edited backup) and returns days that work. */
export function cleanDays(value: unknown): Days {
  if (!value || typeof value !== 'object') return {}
  const valid = ([day, seconds]: [string, unknown]) =>
    /^\d{4}-\d\d-\d\d$/.test(day) && typeof seconds === 'number' && seconds > 0 && seconds <= 86400
  return Object.fromEntries(Object.entries(value).filter(valid)) as Days
}

/** Two records of the same days, from this phone and from a backup: the longer one of each. */
export function mergeDays(a: Days, b: Days): Days {
  const merged = { ...a }
  for (const [day, seconds] of Object.entries(b)) merged[day] = Math.max(merged[day] ?? 0, seconds)
  return merged
}

export const minutesOn = (days: Days, date: Date): number => Math.floor((days[dayKey(date)] ?? 0) / 60)

/** The seven days of the week of `today`, from Monday. */
export function weekOf(today: Date): Date[] {
  const monday = today.getDate() - ((today.getDay() + 6) % 7)
  return Array.from({ length: 7 }, (_, n) => new Date(today.getFullYear(), today.getMonth(), monday + n))
}
