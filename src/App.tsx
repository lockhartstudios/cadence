import { useEffect } from 'react'
import { clearNotice, startLibrary } from './app/library'
import './app/language'
import { useRoute, watchDepth } from './app/route'
import { NightLight } from './components/NightLight'
import { FONTS } from './core/settings'
import { BookView } from './features/book/BookView'
import { DiscoverView } from './features/discover/DiscoverView'
import { GoalsView } from './features/goal/GoalsView'
import { HighlightsView } from './features/highlights/HighlightsView'
import { HomeView } from './features/home/HomeView'
import { LibraryView } from './features/library/LibraryView'
import { ReaderView } from './features/reader/ReaderView'
import { SearchView } from './features/search/SearchView'
import { useUserData } from './storage/userData'

export function App() {
  const font = useUserData((data) => data.settings.font)
  const nightLight = useUserData((data) => data.settings.nightLight)
  const language = useUserData((data) => data.settings.language)

  useEffect(startLibrary, [])
  useEffect(watchDepth, [])
  useEffect(() => {
    const css = FONTS.find(({ id }) => id === font)!.css
    document.documentElement.style.setProperty('--book-font', css)
  }, [font])

  useEffect(() => void document.documentElement.toggleAttribute('data-night', nightLight), [nightLight])

  // Another language draws every text again.
  return (
    <>
      <Screen key={language} />
      <NightLight className="fixed -inset-24 z-100" />
    </>
  )
}

function Screen() {
  const route = useRoute()
  useEffect(() => {
    clearNotice()
    scrollTo(0, 0) // braces matter: newer browsers return a promise, which is not a cleanup function
  }, [route])

  switch (route.view) {
    case 'home':
      return <HomeView />
    case 'discover':
      return <DiscoverView />
    case 'library':
      return <LibraryView />
    case 'search':
      return <SearchView />
    case 'goals':
      return <GoalsView />
    case 'highlights':
      return <HighlightsView key={route.id} id={route.id} />
    case 'book':
      return <BookView key={route.id} id={route.id} />
    case 'reading':
      return <ReaderView key={route.id} id={route.id} />
  }
}
