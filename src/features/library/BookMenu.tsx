import { useEffect, useState } from 'react'
import { errorText } from '../../app/errorText'
import { refreshLibrary, setNotice } from '../../app/library'
import { paths } from '../../app/route'
import { Menu, menuItem } from '../../components/Menu'
import { NEW_BOOK_STATE } from '../../core/bookState'
import { EditSheet } from '../covers/EditSheet'
import { removeBook, type BookMeta } from '../../storage/library'
import { setFinished, useUserData } from '../../storage/userData'
import { strings } from '../../strings'

const CONFIRM_TIME = 3000

interface Props {
  book: BookMeta
  anchor: DOMRect
  onClose: () => void
  onRemoved?: () => void
}

/** What can be done with a book, besides reading it. */
export function BookMenu({ book, anchor, onClose, onRemoved }: Props) {
  const text = strings.library
  const state = useUserData((data) => data.books[book.id]) ?? NEW_BOOK_STATE
  const [editing, setEditing] = useState(false)
  if (editing) return <EditSheet book={book} onClose={onClose} />
  return (
    <Menu anchor={anchor} label={text.menu(book.title)} onClose={onClose}>
      <a href={paths.book(book.id)} className={menuItem} onClick={onClose}>
        {text.details}
      </a>
      <button type="button" className={menuItem} onClick={() => setEditing(true)}>
        {strings.edit.title}
      </button>
      {!!state.highlights.length && (
        <a href={paths.highlights(book.id)} className={menuItem} onClick={onClose}>
          {text.highlights}
        </a>
      )}
      <button
        type="button"
        className={menuItem}
        onClick={() => {
          setFinished(book.id, !state.finished)
          onClose()
        }}
      >
        {state.finished ? text.markUnread : text.markRead}
      </button>
      <RemoveButton
        id={book.id}
        onRemoved={() => {
          onClose()
          onRemoved?.()
        }}
      />
    </Menu>
  )
}

/** Asks for a second tap, because removing cannot be undone. */
function RemoveButton({ id, onRemoved }: { id: string; onRemoved: () => void }) {
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!asking) return
    const timer = setTimeout(() => setAsking(false), CONFIRM_TIME)
    return () => clearTimeout(timer)
  }, [asking])

  async function remove() {
    let problem = ''
    try {
      await removeBook(id)
      onRemoved()
    } catch (error) {
      problem = `${strings.library.removeFailed} ${errorText(error)}`
    }
    setNotice(problem)
    await refreshLibrary()
  }

  return (
    <button
      type="button"
      className={`${menuItem} text-focus ${asking ? 'font-semibold' : ''}`}
      onClick={() => (asking ? void remove() : setAsking(true))}
    >
      {asking ? strings.library.confirmRemove : strings.library.remove}
    </button>
  )
}
