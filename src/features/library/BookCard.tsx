import { useState } from 'react'
import { paths } from '../../app/route'
import { Icon } from '../../components/Icon'
import { iconButton } from '../../components/styles'
import { NEW_BOOK_STATE } from '../../core/bookState'
import type { BookMeta } from '../../storage/library'
import { useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { BookCover } from '../covers/BookCover'
import { BookMenu } from './BookMenu'
import { percentRead, statusText } from './status'
import { useLongPress } from './useLongPress'

const Progress = ({ percent }: { percent: number }) => (
  <span aria-hidden className="block h-1 overflow-hidden rounded-full bg-ink/20">
    <span className="block h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
  </span>
)

/** A book of the library, in the grid or in the list. Holding it opens the same menu as •••. */
export function BookCard({ book, layout }: { book: BookMeta; layout: 'grid' | 'list' }) {
  const state = useUserData((data) => data.books[book.id]) ?? NEW_BOOK_STATE
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const press = useLongPress((element) => setAnchor(element.getBoundingClientRect()))
  const percent = percentRead(state, book.wordCount)
  const status = <span className="text-[13px] text-soft">{statusText(state, book.wordCount)}</span>
  const more = (
    <button
      type="button"
      aria-label={strings.library.menu(book.title)}
      aria-expanded={!!anchor}
      className={`${iconButton} -mr-2.5 text-soft`}
      onClick={(event) => setAnchor(event.currentTarget.getBoundingClientRect())}
    >
      <Icon name="more" />
    </button>
  )
  const menu = anchor && <BookMenu book={book} anchor={anchor} onClose={() => setAnchor(null)} />

  if (layout === 'list')
    return (
      <li className="flex items-center gap-2 border-b border-line py-2.5">
        <a href={paths.book(book.id)} draggable={false} className="flex min-w-0 flex-1 items-center gap-4" {...press}>
          <BookCover book={book} className="max-w-13" />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-semibold">{book.title}</span>
            <span className="mb-1.5 block truncate text-sm text-soft">{book.author}</span>
            <Progress percent={percent} />
            {status}
          </span>
        </a>
        {more}
        {menu}
      </li>
    )
  return (
    <li className="min-w-0">
      <a href={paths.book(book.id)} draggable={false} className="block" {...press}>
        <BookCover book={book} />
        <span className="mt-3 line-clamp-2 text-[15px] leading-snug font-semibold">{book.title}</span>
        <span className="mb-2 block h-5 truncate text-[13px] text-soft">{book.author}</span>
        <Progress percent={percent} />
      </a>
      <div className="flex items-center justify-between">
        {status}
        {more}
      </div>
      {menu}
    </li>
  )
}
