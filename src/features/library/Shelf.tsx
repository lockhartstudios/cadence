import type { CatalogBook } from '../../catalog/books'
import { paths } from '../../app/route'
import type { BookMeta } from '../../storage/library'
import { useUserData } from '../../storage/userData'
import { BookCover } from '../covers/BookCover'
import { asAnyBook, type AnyBook } from '../covers/cover'
import { readingTime } from './status'

function Item({ id, book, detail }: { id: string; book: AnyBook; detail: string }) {
  return (
    <li className="w-29 min-[900px]:w-36">
      <a href={paths.book(id)} draggable={false} className="block">
        <BookCover book={book} />
        <span className="mt-2.5 block truncate text-sm font-semibold">{book.title}</span>
        <span className="block truncate text-[13px] text-soft">{detail}</span>
      </a>
    </li>
  )
}

/** Books of the library in a row. */
export const BookShelf = ({ books }: { books: BookMeta[] }) => (
  <ul className="shelf">
    {books.map((book) => (
      <Item key={book.id} id={book.id} book={book} detail={book.author} />
    ))}
  </ul>
)

/** Classics in a row, with the time they take at the reader's own speed. */
export function ClassicShelf({ books }: { books: CatalogBook[] }) {
  const wpm = useUserData((data) => data.settings.wpm)
  return (
    <ul className="shelf">
      {books.map((book) => (
        <Item key={book.id} id={book.id} book={asAnyBook(book)} detail={readingTime(book.words, wpm)} />
      ))}
    </ul>
  )
}
