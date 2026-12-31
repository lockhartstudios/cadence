import { useEffect, useRef } from 'react'
import type { BookText } from '../../core/book'
import { setHighlight } from '../../core/highlights'
import { button, iconButton } from '../../components/styles'
import { getBookState, updateBookState, useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { highlightStyle } from './colors'

interface Props {
  bookId: string
  title: string
  book: BookText
  onClose: () => void
  onOpen: (word: number) => void
}

const DAY = 24 * 60 * 60 * 1000

function dayText(time: number): string {
  if (!time) return ''
  const midnight = (date: Date) => date.setHours(0, 0, 0, 0)
  const days = Math.round((midnight(new Date()) - midnight(new Date(time))) / DAY)
  if (days < 1) return strings.highlights.today
  return days === 1 ? strings.highlights.yesterday : new Date(time).toLocaleDateString()
}

/** Every highlight of the book. Tapping one goes to it. */
export function HighlightsList({ bookId, title, book, onClose, onOpen }: Props) {
  const highlights = useUserData((data) => data.books[bookId]?.highlights) ?? []
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current!.showModal(), [])

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={strings.highlights.title}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-auto bg-bg px-5 pt-[calc(env(safe-area-inset-top,0px)+0.8rem)] pb-8 text-ink"
    >
      <header className="flex items-center justify-between gap-4">
        <h2 className="truncate font-bold">{title}</h2>
        <button type="button" aria-label={strings.close} className={iconButton} onClick={onClose}>
          ✕
        </button>
      </header>
      <p className="text-sm text-soft">{strings.highlights.title}</p>
      {!highlights.length && <p className="mt-4">{strings.highlights.empty}</p>}
      <ul>
        {highlights.map((h) => (
          <li key={h.from} className="border-b border-line py-4">
            <button type="button" className="flex w-full justify-between gap-4 text-left" onClick={() => onOpen(h.from)}>
              <span className="line-clamp-2">
                <span style={highlightStyle(h.color)}>{book.words.slice(h.from, h.to + 1).join(' ')}</span>
              </span>
              <span className="text-sm text-soft">{Math.round((h.from / book.words.length) * 100)}%</span>
            </button>
            <div className="mt-2.5 flex items-center justify-between text-sm text-soft">
              <span>{dayText(h.at)}</span>
              <button
                type="button"
                className={button}
                onClick={() =>
                  updateBookState(bookId, {
                    highlights: setHighlight(getBookState(bookId).highlights, h.from, h.to, null, 0),
                  })
                }
              >
                {strings.highlights.remove}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
