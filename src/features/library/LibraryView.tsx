import { useState, type ReactNode } from 'react'
import { shareApp } from '../../app/share'
import { importFiles } from '../../app/importBooks'
import { useLibrary } from '../../app/library'
import { paths } from '../../app/route'
import { Nav } from '../../components/Nav'
import { Notices } from '../../components/Notices'
import { button, primaryButton } from '../../components/styles'
import { SampleBooks } from '../../dev/SampleBooks'
import type { BookMeta } from '../../storage/library'
import { useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { AddMenu } from './AddMenu'
import { BookCard, Cover } from './BookCard'
import { InstallGuide } from './InstallGuide'
import { homeBooks } from './recent'

export function LibraryView({ view }: { view: 'home' | 'library' | 'search' }) {
  const books = useLibrary((library) => library.books)
  return (
    <>
      <main className="mx-auto max-w-160 p-4 pb-24">
        <header className="mb-2 flex flex-wrap items-center justify-between">
          <h1 className="text-[1.3rem] font-bold">{strings.appName}</h1>
          <AddMenu />
        </header>
        <Notices />
        {books && view !== 'search' && <InstallGuide hasBooks={books.length > 0} />}
        {!books ? (
          <p className="text-soft">{strings.loading}</p>
        ) : !books.length ? (
          <EmptyLibrary />
        ) : view === 'home' ? (
          <Home books={books} />
        ) : view === 'search' ? (
          <Search books={books} />
        ) : (
          <Section title={strings.library.title}>
            <Shelf books={books} />
          </Section>
        )}
        {books && view !== 'search' && (
          <button type="button" className={`${button} mt-4 block`} onClick={() => void shareApp()}>
            {strings.share.button}
          </button>
        )}
        {import.meta.env.DEV && <SampleBooks onFile={(file) => importFiles([file])} />}
      </main>
      <Nav view={view} />
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

const shelf = 'grid grid-cols-2 gap-y-5'

const Shelf = ({ books }: { books: BookMeta[] }) => (
  <ul className={shelf}>
    {books.map((book) => (
      <BookCard key={book.id} book={book} />
    ))}
  </ul>
)

function EmptyLibrary() {
  return (
    <>
      <p className="text-soft">{strings.library.empty}</p>
      <p className="mb-4 text-soft">{strings.library.lockedHint}</p>
      <div aria-hidden className={shelf}>
        {Array.from({ length: 6 }, (_, n) => (
          <div key={n} className="h-56 border-b-[0.6rem] border-[#8e848c]" />
        ))}
      </div>
    </>
  )
}

function Home({ books }: { books: BookMeta[] }) {
  const states = useUserData((data) => data.books)
  const { current, recent } = homeBooks(books, states)
  if (!current && !recent.length) return <p>{strings.library.nothingRead}</p>
  return (
    <>
      {current && (
        <Section title={strings.library.continueReading}>
          <a href={paths.read(current.id)} className="block text-center">
            <Cover book={current} />
            <span className="mt-1.5 block truncate text-sm text-soft">{current.title}</span>
            <span className="mb-2 block truncate text-sm text-soft">{states[current.id]?.chapter}</span>
            <span className={`${primaryButton} block`}>{strings.library.continueReading}</span>
          </a>
        </Section>
      )}
      {!!recent.length && (
        <Section title={strings.library.recentlyRead}>
          <Shelf books={recent} />
        </Section>
      )}
    </>
  )
}

function Search({ books }: { books: BookMeta[] }) {
  const [query, setQuery] = useState('')
  const text = plain(query.trim())
  const found = books.filter((book) => plain(`${book.title} ${book.author}`).includes(text))
  return (
    <Section title={strings.library.searchTitle}>
      <input
        type="search"
        aria-label={strings.library.searchTitle}
        placeholder={strings.library.searchPlaceholder}
        className="mb-4 w-full rounded-md border border-line bg-page p-2.5"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {found.length ? <Shelf books={found} /> : <p role="status">{strings.library.noResults}</p>}
    </Section>
  )
}

/** Ignores capitals and accents, so "nunez" finds "Núñez". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
