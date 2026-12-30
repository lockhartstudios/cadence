import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from '../src/App'
import { strings } from '../src/strings'

test('shows the app name and the empty library message', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: strings.appName })).toBeTruthy()
  expect(screen.getByText(strings.emptyLibrary)).toBeTruthy()
})
