import { useState } from 'react'
import { useLibrary } from '../../app/library'
import { paths } from '../../app/route'
import { CATALOG } from '../../catalog/books'
import { Page, Section } from '../../components/Page'
import { strings } from '../../strings'
import { BookCover } from '../covers/BookCover'
import { asAnyBook, type AnyBook } from '../covers/cover'
import { inLibrary } from '../library/recent'

/** Ignores capitals and accents, so "nunez" finds "Núñez". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()

export function SearchView() {
  const text = strings.library
  const books = useLibrary((library) => library.books) ?? []
  const [query, setQuery] = useState('')
  const wanted = plain(query.trim())
  const matches = (book: { title: string; author: string }) => plain(`${book.title} ${book.author}`).includes(wanted)
  const yours = books.filter(matches)
  const classics = CATALOG.filter((book) => !inLibrary(books, book.id) && matches(book))
  return (
    <Page view="search" title={strings.nav.search}>
      <input
        type="search"
        aria-label={text.searchTitle}
        placeholder={text.searchPlaceholder}
        className="mb-6 min-h-12 w-full rounded-2xl bg-page px-4 text-[17px] placeholder:text-soft"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {!!yours.length && (
        <Section title={text.yours}>
          <Results books={yours.map((book) => ({ id: book.id, book }))} />
        </Section>
      )}
      {!!classics.length && (
        <Section title={text.classics}>
          <Results books={classics.map((book) => ({ id: book.id, book: asAnyBook(book) }))} />
        </Section>
      )}
      {!yours.length && !classics.length && <p role="status">{text.noResults}</p>}
    </Page>
  )
}

const Results = ({ books }: { books: { id: string; book: AnyBook }[] }) => (
  <ul className="grid grid-cols-3 gap-x-4 gap-y-5 min-[560px]:grid-cols-4 min-[900px]:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]">
    {books.map(({ id, book }) => (
      <li key={id}>
        <a href={paths.book(id)} className="block">
          <BookCover book={book} />
          <span className="mt-2 line-clamp-2 text-[13px] leading-snug font-semibold">{book.title}</span>
        </a>
      </li>
    ))}
  </ul>
)
