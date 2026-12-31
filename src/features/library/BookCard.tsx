import { useEffect, useState } from 'react'
import { errorText } from '../../app/errorText'
import { refreshLibrary, setNotice } from '../../app/library'
import { paths } from '../../app/route'
import { NEW_BOOK_STATE, type BookState } from '../../core/bookState'
import { removeBook, type BookMeta } from '../../storage/library'
import { updateBookState, useUserData } from '../../storage/userData'
import { strings } from '../../strings'

const CONFIRM_TIME = 3000
// Looks small, but the area that answers to a finger is 44 px high.
const smallButton =
  'relative rounded-lg border border-line px-2.5 py-1.5 text-xs text-soft after:absolute after:inset-x-0 after:-inset-y-[7px]'

function status({ finished, position }: BookState, wordCount: number): string {
  if (finished) return strings.library.finished
  if (!position) return strings.library.notStarted
  return strings.library.percentRead(Math.max(1, Math.min(99, Math.floor((position / wordCount) * 100))))
}

export function Cover({ book }: { book: BookMeta }) {
  const shape = 'mx-auto block w-full max-w-36 rounded-[3px] shadow-[0_4px_10px_#0006]'
  return book.cover ? (
    <img src={book.cover} alt="" className={shape} />
  ) : (
    <div
      aria-hidden
      className={`${shape} flex aspect-2/3 items-center justify-center overflow-hidden border-2 border-[#8e848c] bg-[#5b2a4a] p-2 text-center text-sm wrap-anywhere text-[#d9d0d0]`}
    >
      {book.title}
    </div>
  )
}

export function BookCard({ book }: { book: BookMeta }) {
  const state = useUserData((data) => data.books[book.id]) ?? NEW_BOOK_STATE
  return (
    <li className="flex min-w-0 flex-col items-center justify-end border-b-[0.6rem] border-[#8e848c] px-2.5 text-center">
      <a href={paths.read(book.id)} className="block w-full">
        <Cover book={book} />
        <span className="mt-1.5 block truncate text-sm text-soft">{book.title}</span>
      </a>
      <span className="text-sm font-semibold">{status(state, book.wordCount)}</span>
      <div className="mt-1 mb-3 flex flex-col items-center gap-3.5">
        <button
          type="button"
          className={smallButton}
          onClick={() => updateBookState(book.id, { finished: !state.finished })}
        >
          {state.finished ? strings.library.markUnread : strings.library.markRead}
        </button>
        <RemoveButton id={book.id} />
      </div>
    </li>
  )
}

/** Asks for a second tap, because removing cannot be undone. */
function RemoveButton({ id }: { id: string }) {
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!asking) return
    const timer = setTimeout(() => setAsking(false), CONFIRM_TIME)
    return () => clearTimeout(timer)
  }, [asking])

  async function remove() {
    try {
      await removeBook(id)
      setNotice('')
    } catch (error) {
      setNotice(`${strings.library.removeFailed} ${errorText(error)}`)
    }
    await refreshLibrary()
  }

  return (
    <button type="button" className={smallButton} onClick={() => (asking ? void remove() : setAsking(true))}>
      {asking ? strings.library.confirmRemove : strings.library.remove}
    </button>
  )
}
