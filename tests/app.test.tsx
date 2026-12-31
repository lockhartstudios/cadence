import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { App } from '../src/App'
import { parseHash } from '../src/app/route'
import { strings } from '../src/strings'

test('a new reader sees how to begin', async () => {
  vi.stubGlobal('scrollTo', () => {})
  render(<App />)
  expect(screen.getByRole('heading', { name: strings.nav.home })).toBeTruthy()
  expect(await screen.findByText(strings.library.empty)).toBeTruthy()
})

test.each([
  ['', { view: 'home' }],
  ['#/library', { view: 'library' }],
  ['#/read/my%20book.epub158', { view: 'reading', id: 'my book.epub158' }],
  ['#/discover', { view: 'discover' }],
  ['#/book/alice', { view: 'book', id: 'alice' }],
  ['#/highlights', { view: 'highlights' }],
  ['#/highlights/abc', { view: 'highlights', id: 'abc' }],
  ['#/book', { view: 'home' }],
  ['#/read/%E0%A4%A', { view: 'library' }],
  ['#/unknown', { view: 'home' }],
])('address %j', (hash, route) => expect(parseHash(hash)).toEqual(route))
