import { importFiles } from '../../app/importBooks'
import { useLibrary } from '../../app/library'
import { paths } from '../../app/route'
import { Icon } from '../../components/Icon'
import { Page } from '../../components/Page'
import { Segmented } from '../../components/Segmented'
import { iconButton } from '../../components/styles'
import { LAYOUTS, SORTS, type Sort } from '../../core/settings'
import { SampleBooks } from '../../dev/SampleBooks'
import type { BookMeta } from '../../storage/library'
import { updateSettings, useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { AddMenu } from './AddMenu'
import { BookCard } from './BookCard'
import { EmptyLibrary } from './EmptyLibrary'
import { InstallGuide } from './InstallGuide'
import { sortBooks } from './recent'

export function LibraryView() {
  const books = useLibrary((library) => library.books)
  return (
    <Page
      view="library"
      title={strings.nav.library}
      actions={
        <>
          <a href={paths.highlights()} aria-label={strings.highlights.title} className={iconButton}>
            <Icon name="highlights" />
          </a>
          <AddMenu />
        </>
      }
    >
      {books && <InstallGuide hasBooks={books.length > 0} />}
      {!books ? <p className="text-soft">{strings.loading}</p> : books.length ? <Books books={books} /> : <EmptyLibrary />}
      {import.meta.env.DEV && <SampleBooks onFile={(file) => importFiles([file])} />}
    </Page>
  )
}

function Books({ books }: { books: BookMeta[] }) {
  const text = strings.library
  const layout = useUserData((data) => data.settings.layout)
  const sort = useUserData((data) => data.settings.sort)
  // The order is decided on arrival: marking a book as read must not make it jump.
  const sorted = sortBooks(books, useUserData.getState().books, sort)
  return (
    <>
      <div className="mb-5 flex items-center gap-3">
        <div className="flex-1 min-[900px]:max-w-70">
          <Segmented
            label={text.layout}
            value={layout}
            options={LAYOUTS.map((value) => ({ value, label: text[value] }))}
            onChange={(layout) => updateSettings({ layout })}
          />
        </div>
        <select
          aria-label={text.sort}
          className="rounded-full bg-raised pl-4 text-sm font-semibold"
          value={sort}
          onChange={(event) => updateSettings({ sort: event.target.value as Sort })}
        >
          {SORTS.map((value) => (
            <option key={value} value={value}>
              {text.sorts[value]}
            </option>
          ))}
        </select>
      </div>
      <ul
        className={
          layout === 'grid'
            ? 'grid grid-cols-2 gap-x-5 gap-y-6 min-[560px]:grid-cols-3 min-[900px]:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]'
            : 'min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-x-10'
        }
      >
        {sorted.map((book) => (
          <BookCard key={book.id} book={book} layout={layout} />
        ))}
      </ul>
    </>
  )
}
