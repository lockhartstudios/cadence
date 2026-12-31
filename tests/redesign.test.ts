import { expect, test } from 'vitest'
import { CATALOG } from '../src/catalog/books'
import { cleanDays, dayKey, mergeDays, minutesOn, weekOf } from '../src/core/days'
import { CLASSICS, coverSvg, designArt, DESIGNS, generatedArt, titleLines } from '../src/features/covers/art'
import { forWhiteText } from '../src/features/covers/cover'
import { language, setLanguage, strings } from '../src/strings'
import { en } from '../src/strings/en'
import { es } from '../src/strings/es'

test('both languages say everything, and Spanish is not a copy', () => {
  const texts = (value: object, path = ''): [string, unknown][] =>
    Object.entries(value).flatMap(([key, inner]) =>
      inner && typeof inner === 'object' ? texts(inner, `${path}${key}.`) : [[path + key, inner]],
    )
  const spanish = new Map(texts(es))
  expect([...spanish.keys()].sort()).toEqual(texts(en).map(([key]) => key).sort())
  const same = texts(en).filter(([key, text]) => typeof text === 'string' && spanish.get(key) === text)
  expect(same.map(([key]) => key)).toEqual(['appName', 'book.genres.romance'])
})

test('the language follows the phone unless one is chosen', () => {
  setLanguage('auto')
  expect(language).toBe('en') // jsdom says en-US
  setLanguage('es')
  expect(strings.nav.home).toBe('Inicio')
  expect(document.documentElement.lang).toBe('es')
  setLanguage('en')
  expect(strings.nav.home).toBe('Home')
})

test('a title always gets the same cover, and different ones differ', () => {
  const svg = (title: string) => coverSvg(generatedArt(title, 'Someone'))
  expect(svg('El tren de las seis')).toBe(svg('El tren de las seis'))
  const titles = ['Notes', 'El tren de las seis', 'Report 2026', 'Tides', 'My trip', 'Recipes']
  expect(new Set(titles.map((t) => svg(t).replace(/<text.*?<\/text>/g, ''))).size).toBeGreaterThan(3)
})

test('titles are cut in short lines, and cannot break the drawing', () => {
  expect(titleLines('El tren de las seis')).toEqual(['El tren de', 'las seis'])
  const long = titleLines('a_very_long_file_name_without_spaces_exported_twice_final_version')
  expect(long).toHaveLength(4)
  expect(long.every((line) => line.length <= 13)).toBe(true)
  expect(long[3]).toMatch(/…$/)
  const svg = coverSvg(generatedArt('<b>"A" & B', '<script>'))
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  expect(doc.querySelector('parsererror, script, b')).toBeNull()
  expect(doc.querySelector('text')!.textContent).toBe('<b>"A" & B')
})

test('every classic has its drawing, and white text reads on any cover colour', () => {
  expect(CATALOG.map((book) => book.id).sort()).toEqual(Object.keys(CLASSICS).sort())
  expect(forWhiteText([0, 0, 0])).toBe('rgb(0 0 0)')
  const [r] = forWhiteText([255, 255, 255]).match(/\d+/g)!.map(Number)
  expect(r).toBeLessThan(120)
})

test('reading days use the local date, weeks start on Monday and damaged data is dropped', () => {
  const late = new Date(2026, 11, 31, 23, 50)
  expect(dayKey(late)).toBe('2026-12-31')
  expect(weekOf(late).map(dayKey)).toEqual([
    '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
  ])
  expect(weekOf(new Date(2027, 0, 3)).map(dayKey)[0]).toBe('2026-12-28') // a Sunday
  const days = cleanDays({ '2026-12-31': 119, yesterday: 60, '2026-12-30': 'x', '2026-12-29': -5 })
  expect(days).toEqual({ '2026-12-31': 119 })
  expect(minutesOn(days, late)).toBe(1)
  expect(mergeDays(days, { '2026-12-31': 60, '2026-12-01': 30 })).toEqual({ '2026-12-31': 119, '2026-12-01': 30 })
})

test('covers to choose from are all different, and carry the title of the book', () => {
  const svgs = DESIGNS.map((name) => coverSvg(designArt(name, 'Notes & ideas', 'Me')))
  expect(new Set(svgs).size).toBe(DESIGNS.length)
  expect(svgs.every((svg) => svg.includes('Notes &#38;') && !svg.includes('Dracula'))).toBe(true)
  // A long title gets smaller letters over a drawing.
  expect(coverSvg(designArt('alice', 'One hundred years of something', ''))).toContain('font-size="19"')
  expect(designArt('gone', 'Notes', '')).toEqual(generatedArt('Notes', ''))
})
