import { CATALOG, catalogBook, type CatalogBook } from '../../catalog/books'
import { paths } from '../../app/route'
import { Page, Section } from '../../components/Page'
import { useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { BookCover } from '../covers/BookCover'
import { asAnyBook, useCoverTone } from '../covers/cover'
import { AddMenu } from '../library/AddMenu'
import { ClassicShelf } from '../library/Shelf'
import { readingTime } from '../library/status'

const pick = (...ids: string[]) => ids.map((id) => catalogBook(id)!)

const FEATURED = pick('time', 'quij', 'moby')
const SHELVES = [
  ['finishSoon', CATALOG.filter((book) => book.words < 55_000)],
  ['spanish', CATALOG.filter((book) => book.language === 'es')],
  ['gothic', pick('drac', 'frank', 'jekyll', 'jane')],
  ['adventure', pick('island', 'moby', 'alice', 'quij')],
  ['timeless', pick('pride', 'sher', 'jane')],
] as const

export function DiscoverView() {
  const text = strings.discover
  return (
    <Page view="discover" title={text.title} actions={<AddMenu />}>
      <ul className="shelf mb-5 min-[900px]:mb-7">
        {FEATURED.map((book) => (
          <Feature key={book.id} book={book} />
        ))}
      </ul>
      {SHELVES.map(([name, books]) => (
        <Section key={name} title={text[name]}>
          <ClassicShelf books={books} />
        </Section>
      ))}
      <p className="text-sm text-soft">{text.free}</p>
    </Page>
  )
}

function Feature({ book }: { book: CatalogBook }) {
  const wpm = useUserData((data) => data.settings.wpm)
  const item = asAnyBook(book)
  return (
    <li className="w-[min(82vw,34rem)]">
      <a
        href={paths.book(book.id)}
        draggable={false}
        className="flex h-full items-center justify-between gap-4 rounded-[24px] p-5 text-white"
        style={{ background: useCoverTone(item) }}
      >
        <span className="min-w-0">
          <span className="block text-[23px] leading-tight font-bold tracking-tight min-[900px]:text-3xl">
            {strings.discover.taglines[book.id]}
          </span>
          <span className="mt-3 block text-sm text-white/85">{book.title}</span>
          <span className="block text-sm text-white/85">{readingTime(book.words, wpm)}</span>
        </span>
        <BookCover book={item} className="max-w-27 min-[900px]:max-w-36" />
      </a>
    </li>
  )
}
