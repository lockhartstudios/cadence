import { useState } from 'react'
import { errorText } from '../../app/errorText'
import { refreshLibrary } from '../../app/library'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { button, primaryButton } from '../../components/styles'
import { makeCover } from '../../parsers/cover'
import { updateMeta, type BookMeta } from '../../storage/library'
import { strings } from '../../strings'
import { DESIGNS } from './art'
import { BookCover } from './BookCover'

/** Sharp also in the large cover of a computer. */
const PHOTO_WIDTH = 600

const input = 'mt-1 min-h-11 w-full rounded-lg bg-raised px-3 text-base text-ink'

/** Changes the title, author and cover of a book of the library. The original cover is never lost. */
export function EditSheet({ book, onClose }: { book: BookMeta; onClose: () => void }) {
  const text = strings.edit
  const [title, setTitle] = useState(book.title)
  const [author, setAuthor] = useState(book.author)
  const [design, setDesign] = useState(book.design ?? '')
  const [photo, setPhoto] = useState(book.photo ?? '')
  const [problem, setProblem] = useState('')
  // Without a title the old one stays, so the book can always be found.
  const named = { title: title.trim() || book.title, author: author.trim() }
  const draft: BookMeta = { ...book, ...named, design, photo }

  async function choosePhoto(files: HTMLInputElement) {
    const file = files.files?.[0]
    files.value = ''
    if (!file) return
    const image = await makeCover([file], PHOTO_WIDTH).catch(() => '')
    setProblem(image ? '' : text.badImage)
    if (!image) return
    setPhoto(image)
    setDesign('photo')
  }

  async function save() {
    try {
      await updateMeta(book.id, { ...named, design, photo })
      await refreshLibrary()
      onClose()
    } catch (error) {
      setProblem(errorText(error))
    }
  }

  const option = (value: string, name: string) => (
    <li key={value}>
      <button
        type="button"
        aria-label={name}
        aria-pressed={design === value}
        className="block w-full rounded-[7px] aria-pressed:outline-3 aria-pressed:outline-offset-2 aria-pressed:outline-accent"
        onClick={() => setDesign(value)}
      >
        <BookCover book={{ ...draft, design: value }} />
      </button>
    </li>
  )

  return (
    <Sheet title={text.title} onClose={onClose}>
      <div className="flex items-start gap-4">
        <BookCover book={draft} className="max-w-26 shrink-0" />
        <div className="min-w-0 flex-1 text-sm text-soft">
          <label className="block">
            {text.name}
            <input type="text" className={input} value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className="mt-2.5 block">
            {text.author}
            <input type="text" className={input} value={author} onChange={(event) => setAuthor(event.target.value)} />
          </label>
        </div>
      </div>
      <label
        className={`${button} relative mt-4 flex items-center justify-center gap-2 focus-within:outline-2 focus-within:outline-accent`}
      >
        <Icon name="plus" size={20} />
        {text.photo}
        <input
          type="file"
          accept="image/*"
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          onChange={(event) => void choosePhoto(event.target)}
        />
      </label>
      <h3 className="mt-5 mb-3 font-semibold">{text.covers}</h3>
      <ul className="grid grid-cols-4 gap-3.5">
        {option('', text.original)}
        {photo && option('photo', text.yourPhoto)}
        {DESIGNS.map((name, n) => option(name, text.design(n + 1)))}
      </ul>
      <div className="sticky bottom-[calc(-1.5rem-env(safe-area-inset-bottom,0px))] -mx-5 mt-4 -mb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] bg-page px-5 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]">
        <p role="alert" className="text-sm text-focus not-empty:mb-3">
          {problem}
        </p>
        <button type="button" className={`${primaryButton} w-full`} onClick={() => void save()}>
          {text.save}
        </button>
      </div>
    </Sheet>
  )
}
