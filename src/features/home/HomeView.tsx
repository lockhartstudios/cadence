import { useState } from 'react'
import { useLibrary } from '../../app/library'
import { paths } from '../../app/route'
import { CATALOG } from '../../catalog/books'
import { Icon } from '../../components/Icon'
import { Page, Section } from '../../components/Page'
import { iconButton } from '../../components/styles'
import type { BookMeta } from '../../storage/library'
import { useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { BookCover } from '../covers/BookCover'
import { useCoverTone } from '../covers/cover'
import { GoalCard } from '../goal/GoalCard'
import { AddMenu } from '../library/AddMenu'
import { EmptyLibrary } from '../library/EmptyLibrary'
import { InstallGuide } from '../library/InstallGuide'
import { homeBooks, inLibrary } from '../library/recent'
import { BookShelf, ClassicShelf } from '../library/Shelf'
import { percentRead, readingTime } from '../library/status'
import { SettingsSheet } from '../settings/SettingsSheet'

const SHORT = 55_000

export function HomeView() {
  const books = useLibrary((library) => library.books)
  const [settingsOpen, setSettingsOpen] = useState(false)
  return (
    <Page
      view="home"
      title={strings.nav.home}
      actions={
        <>
          <button
            type="button"
            aria-label={strings.settings.title}
            className={iconButton}
            onClick={() => setSettingsOpen(true)}
          >
            <Icon name="settings" />
          </button>
          <AddMenu />
        </>
      }
    >
      {books && <InstallGuide hasBooks={books.length > 0} />}
      {!books ? <p className="text-soft">{strings.loading}</p> : books.length ? <Home books={books} /> : <EmptyLibrary />}
      {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} />}
    </Page>
  )
}

function Home({ books }: { books: BookMeta[] }) {
  const text = strings.library
  const states = useUserData((data) => data.books)
  const { current, recent, upNext } = homeBooks(books, states)
  const short = CATALOG.filter((book) => book.words < SHORT && !inLibrary(books, book.id))
  return (
    <>
      <div className="mb-7 grid gap-4 min-[900px]:grid-cols-2">
        {current ? <Continue book={current} /> : <p className="text-soft">{text.nothingRead}</p>}
        <GoalCard />
      </div>
      {!!upNext.length && (
        <Section title={text.upNext}>
          <BookShelf books={upNext} />
        </Section>
      )}
      {!!recent.length && (
        <Section title={text.recentlyRead}>
          <BookShelf books={recent} />
        </Section>
      )}
      {!!short.length && (
        <Section title={text.shortReads}>
          <ClassicShelf books={short} />
        </Section>
      )}
    </>
  )
}

/** The current book, over the colour of its cover. */
function Continue({ book }: { book: BookMeta }) {
  const state = useUserData((data) => data.books[book.id])!
  const wpm = useUserData((data) => data.settings.wpm)
  const percent = percentRead(state, book.wordCount)
  const left = readingTime(book.wordCount - state.position, wpm)
  return (
    <section
      className="flex flex-col justify-between gap-4 rounded-[24px] p-4 text-white"
      style={{ background: useCoverTone(book) }}
    >
      <h2 className="sr-only">{strings.library.continueReading}</h2>
      <a href={paths.book(book.id)} className="flex items-end gap-4">
        <BookCover book={book} className="max-w-28" />
        <span className="min-w-0 flex-1 pb-1">
          <span className="line-clamp-3 text-xl leading-tight font-bold tracking-tight">{book.title}</span>
          <span className="mt-1.5 mb-3 line-clamp-2 text-sm text-white/85">{state.chapter}</span>
          <span aria-hidden className="block h-1 overflow-hidden rounded-full bg-white/30">
            <span className="block h-full rounded-full bg-white" style={{ width: `${percent}%` }} />
          </span>
          <span className="mt-2 block text-[13px] text-white/85">
            {percent}% · {strings.library.minutesLeft(left)}
          </span>
        </span>
      </a>
      <a
        href={paths.read(book.id)}
        className="flex min-h-12 items-center justify-center rounded-full bg-white text-[17px] font-semibold text-black"
      >
        {strings.library.resume}
      </a>
    </section>
  )
}
