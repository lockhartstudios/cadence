import { useState } from 'react'
import { addClassic } from '../../app/importBooks'
import { useLibrary } from '../../app/library'
import { goBack, paths } from '../../app/route'
import { catalogBook } from '../../catalog/books'
import { Icon } from '../../components/Icon'
import { Nav } from '../../components/Nav'
import { Notices } from '../../components/Notices'
import { BackButton, Page } from '../../components/Page'
import { iconButton, primaryButton, readButton } from '../../components/styles'
import { NEW_BOOK_STATE } from '../../core/bookState'
import { WPM } from '../../core/settings'
import { readAgain, updateSettings, useUserData } from '../../storage/userData'
import { language, strings } from '../../strings'
import { BookCover } from '../covers/BookCover'
import { EditSheet } from '../covers/EditSheet'
import { asAnyBook, useCoverTone, type AnyBook } from '../covers/cover'
import { BookMenu } from '../library/BookMenu'
import { inLibrary } from '../library/recent'
import { percentRead, readingTime } from '../library/status'

const NOTHING: AnyBook = { title: '', author: '' }

/** Details of one book, whether it is in the library or a classic still to be added. */
export function BookView({ id }: { id: string }) {
  const books = useLibrary((library) => library.books)
  const meta = books && inLibrary(books, id)
  const classic = catalogBook(meta ? meta.catalogId : id)
  const state = useUserData((data) => (meta ? data.books[meta.id] : undefined)) ?? NEW_BOOK_STATE
  const wpm = useUserData((data) => data.settings.wpm)
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const [editing, setEditing] = useState(false)
  const book = meta ?? (classic ? asAnyBook(classic) : NOTHING)
  const tone = useCoverTone(book)
  const text = strings.book

  if (!books || (!meta && !classic))
    return (
      <Page view="book" title="" parent={paths.library}>
        <p>{books ? strings.reader.notFound : strings.loading}</p>
      </Page>
    )

  const words = meta?.wordCount ?? classic!.words
  const percent = percentRead(state, words)
  const started = percent > 0 && !state.finished
  const genre = classic ? text.genres[classic.genre] : meta?.genre
  const facts = [book.author, classic?.year ?? meta?.year, genre].filter(Boolean).join(' · ')
  const about = classic?.about[language] ?? meta?.about

  return (
    <>
      <main className="appear min-[900px]:ml-55 min-[900px]:grid min-[900px]:min-h-dvh min-[900px]:grid-cols-[2fr_3fr] min-[900px]:[--gutter:2.5rem]">
        <div style={{ background: tone }} className="px-(--gutter) pt-[calc(env(safe-area-inset-top,0px)+0.5rem)] pb-16 text-white min-[900px]:pt-8">
          <div className="flex justify-between">
            <BackButton parent={paths.library} className="-ml-3" />
            {meta && (
              <button
                type="button"
                aria-label={strings.library.menu(meta.title)}
                className={`${iconButton} -mr-2`}
                onClick={(event) => setAnchor(event.currentTarget.getBoundingClientRect())}
              >
                <Icon name="more" />
              </button>
            )}
          </div>
          <BookCover book={book} className="mx-auto max-w-42 min-[900px]:mt-6 min-[900px]:max-w-[min(100%,24rem,48dvh)]" />
          {meta && (
            <button
              type="button"
              className="mx-auto mt-3 -mb-6 block min-h-11 rounded-full bg-black/30 px-4 text-[15px] font-semibold min-[900px]:mt-5"
              onClick={() => setEditing(true)}
            >
              {strings.edit.cover}
            </button>
          )}
        </div>
        <div className="relative -mt-8 min-h-[50dvh] rounded-t-[28px] bg-bg px-(--gutter) pt-7 pb-[calc(env(safe-area-inset-bottom,0px)+7rem)] min-[900px]:mt-0 min-[900px]:rounded-none min-[900px]:pt-20 min-[900px]:pb-10">
          <div className="mx-auto max-w-140 min-[900px]:mx-0 min-[900px]:max-w-190">
            <Notices />
            <h1 className="text-[28px] leading-tight min-[900px]:text-5xl font-bold tracking-tight wrap-anywhere">{book.title}</h1>
            <p className="mt-1 mb-5 text-[15px] text-soft">{facts}</p>
            <div className="rounded-[20px] bg-page px-4 pt-5 pb-2 text-center">
              <p className="text-[32px] leading-none font-bold tracking-tight">
                {readingTime(started ? words - state.position : words, wpm)}
              </p>
              <p className="mt-1.5 text-sm text-soft">{started ? text.leftAtSpeed(wpm) : text.atSpeed(wpm)}</p>
              <input
                type="range"
                aria-label={text.speed}
                className="mt-1 h-11 w-full"
                {...WPM}
                value={wpm}
                onChange={(event) => updateSettings({ wpm: Number(event.target.value) })}
              />
            </div>
            <div className="my-5">
              {meta ? (
                <a
                  href={paths.read(meta.id)}
                  className={`${readButton} flex items-center justify-center`}
                  onClick={() => state.finished && readAgain(meta.id)}
                >
                  {state.finished ? text.again : started ? strings.library.resume : text.start}
                </a>
              ) : (
                <AddClassic id={id} />
              )}
            </div>
            {about && <p className="mb-4 leading-relaxed">{about}</p>}
            <p className="text-sm text-soft">
              {[text.words(words.toLocaleString(language)), started && strings.library.percentRead(percent)]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
      </main>
      <Nav view="book" />
      {meta && editing && <EditSheet book={meta} onClose={() => setEditing(false)} />}
      {meta && anchor && (
        <BookMenu
          book={meta}
          anchor={anchor}
          onClose={() => setAnchor(null)}
          onRemoved={() => !classic && goBack(paths.library)}
        />
      )}
    </>
  )
}

function AddClassic({ id }: { id: string }) {
  const [adding, setAdding] = useState(false)
  const [problem, setProblem] = useState('')
  async function add() {
    setAdding(true)
    setProblem((await addClassic(id)) ?? '')
    setAdding(false)
  }
  return (
    <>
      <button type="button" disabled={adding} className={`${primaryButton} w-full disabled:opacity-60`} onClick={() => void add()}>
        {adding ? strings.book.adding : strings.book.add}
      </button>
      {problem && (
        <p role="alert" className="mt-3 text-[15px] text-focus">
          {problem}
        </p>
      )}
    </>
  )
}
