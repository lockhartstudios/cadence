import { useEffect } from 'react'
import { clearNotice, startLibrary } from './app/library'
import { useRoute } from './app/route'
import { FONTS } from './core/settings'
import { LibraryView } from './features/library/LibraryView'
import { ReaderView } from './features/reader/ReaderView'
import { useUserData } from './storage/userData'

export function App() {
  const route = useRoute()
  const font = useUserData((data) => data.settings.font)

  useEffect(startLibrary, [])
  useEffect(() => {
    const css = FONTS.find(({ id }) => id === font)!.css
    // Georgia is on most phones; plain "serif" often means Times.
    document.documentElement.style.setProperty('--book-font', css.replace(/,serif$/, ',Georgia,serif'))
  }, [font])
  useEffect(() => {
    clearNotice()
    scrollTo(0, 0) // braces matter: newer browsers return a promise, which is not a cleanup function
  }, [route])

  return route.view === 'reading' ? <ReaderView key={route.id} id={route.id} /> : <LibraryView view={route.view} />
}
