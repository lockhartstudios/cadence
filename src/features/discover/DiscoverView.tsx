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
      <ul className="shelf mb-5 min-[900px]:mb-7 min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:overflow-visible">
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
    <li className="group w-[min(82vw,34rem)] min-[900px]:w-auto min-[900px]:first:col-span-2">
      <a
        href={paths.book(book.id)}
        draggable={false}
        className="flex h-full items-center justify-between gap-4 rounded-[24px] p-5 text-white min-[900px]:p-8"
        style={{ background: useCoverTone(item) }}
      >
        <span className="min-w-0">
          <span className="block text-[23px] leading-tight font-bold tracking-tight min-[900px]:text-3xl min-[900px]:group-first:text-5xl">
            {strings.discover.taglines[book.id]}
          </span>
          <span className="mt-3 block text-sm text-white/85">{book.title}</span>
          <span className="block text-sm text-white/85">{readingTime(book.words, wpm)}</span>
        </span>
        <BookCover book={item} className="max-w-27 min-[900px]:max-w-36 min-[900px]:group-first:max-w-50" />
      </a>
    </li>
  )
}
