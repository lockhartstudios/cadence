import { useEffect, useState, type ReactNode } from 'react'
import { saveFile } from '../../app/saveFile'
import { useLibrary } from '../../app/library'
import { goTo, paths } from '../../app/route'
import { Icon } from '../../components/Icon'
import { Page, Section } from '../../components/Page'
import { Sheet } from '../../components/Sheet'
import { button, iconButton, primaryButton } from '../../components/styles'
import { HIGHLIGHT_COLORS, type Highlight, type HighlightColor } from '../../core/bookState'
import { setHighlight } from '../../core/highlights'
import { getBook, type BookMeta } from '../../storage/library'
import { getBookState, updateBookState, useUserData } from '../../storage/userData'
import { language, strings } from '../../strings'
import { BookCover } from '../covers/BookCover'
import { coverUrl } from '../covers/cover'
import { ColorDot } from './ColorDot'
import { CARD_COLORS, cardColorOf, colorName } from './colors'
import { MeaningsSheet } from './MeaningsSheet'
import { drawQuote } from './quoteImage'

const DAY = 24 * 60 * 60 * 1000

function dayText(time: number): string {
  if (!time) return ''
  const midnight = (date: Date) => date.setHours(0, 0, 0, 0)
  const days = Math.round((midnight(new Date()) - midnight(new Date(time))) / DAY)
  if (days < 1) return strings.highlights.today
  return days === 1 ? strings.highlights.yesterday : new Date(time).toLocaleDateString(language)
}

/** Words of the books, loaded once each: a highlight only knows its first and last word. */
function useWords(ids: string[]): Record<string, string[]> {
  const [words, setWords] = useState<Record<string, string[]>>({})
  const wanted = ids.filter((id) => !words[id])[0]
  useEffect(() => {
    if (!wanted) return
    let closed = false
    const done = (found: string[]) => !closed && setWords((all) => ({ ...all, [wanted]: found }))
    getBook(wanted).then(
      (book) => done(book?.words ?? []),
      () => done([]),
    )
    return () => {
      closed = true
    }
  }, [wanted])
  return words
}

interface Quote {
  book: BookMeta
  highlight: Highlight
  text: string
}

/** Every highlight, grouped by book. Tapping one opens it as a card. */
export function HighlightsView({ id }: { id?: string }) {
  const text = strings.highlights
  const library = useLibrary((state) => state.books)
  const states = useUserData((data) => data.books)
  const meanings = useUserData((data) => data.settings.meanings)
  const [chosen, setChosen] = useState<HighlightColor | null>(null)
  const [naming, setNaming] = useState(false)
  const all = (library ?? []).filter((book) => (!id || book.id === id) && states[book.id]?.highlights.length)
  const counts = new Map<HighlightColor, number>()
  for (const book of all)
    for (const { color } of states[book.id]!.highlights) counts.set(color, (counts.get(color) ?? 0) + 1)
  // Removing the last one of a colour shows them all again.
  const filter = chosen && counts.has(chosen) ? chosen : null
  const shown = (book: BookMeta) => states[book.id]!.highlights.filter(({ color }) => !filter || color === filter)
  const books = all.filter((book) => shown(book).length)
  const words = useWords(books.map((book) => book.id))
  const [open, setOpen] = useState<Quote | null>(null)
  return (
    <Page
      view="highlights"
      title={text.title}
      parent={paths.library}
      actions={
        <button type="button" aria-label={text.meanings} className={iconButton} onClick={() => setNaming(true)}>
          <Icon name="settings" />
        </button>
      }
    >
      {!!counts.size && (
        <div role="group" aria-label={text.filter} className="mb-6 flex flex-wrap gap-2">
          <Chip pressed={!filter} onClick={() => setChosen(null)}>
            {text.allColors}
          </Chip>
          {HIGHLIGHT_COLORS.filter((color) => counts.has(color)).map((color) => (
            <Chip key={color} pressed={filter === color} onClick={() => setChosen(filter === color ? null : color)}>
              <ColorDot color={color} />
              {colorName(color, meanings)} <span className="opacity-70">{counts.get(color)}</span>
            </Chip>
          ))}
        </div>
      )}
      {library && !books.length && <p className="text-soft">{text.empty}</p>}
      {books.map((book) => (
        <Section key={book.id} title={book.title}>
          <ul className="grid gap-3 min-[900px]:grid-cols-2 min-[1300px]:grid-cols-3">
            {words[book.id] &&
              shown(book).map((highlight) => {
                const quote = words[book.id]!.slice(highlight.from, highlight.to + 1).join(' ')
                const [background, color] = CARD_COLORS[cardColorOf(highlight.color)]!
                return (
                  <li key={highlight.from}>
                    <button
                      type="button"
                      className="flex size-full flex-col justify-between gap-3 rounded-[20px] p-4 text-left"
                      style={{ background, color }}
                      onClick={() => setOpen({ book, highlight, text: quote })}
                    >
                      <span className="line-clamp-5 font-reading text-[19px] leading-snug font-semibold">{quote}</span>
                      <span className="text-[13px] opacity-80">
                        {meanings[highlight.color]?.trim() && <b>{colorName(highlight.color, meanings)} · </b>}
                        {text.place(dayText(highlight.at), Math.round((highlight.from / book.wordCount) * 100))}
                      </span>
                    </button>
                  </li>
                )
              })}
          </ul>
        </Section>
      ))}
      {id && (
        <a href={paths.highlights()} className="flex min-h-11 items-center gap-1 text-accent">
          {text.all}
          <Icon name="next" size={18} />
        </a>
      )}
      {naming && <MeaningsSheet onClose={() => setNaming(false)} />}
      {open && <QuoteSheet quote={open} onClose={() => setOpen(null)} />}
    </Page>
  )
}

const Chip = ({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-pressed={pressed}
    onClick={onClick}
    className="flex min-h-11 items-center gap-2 rounded-full bg-page px-4 text-[15px] font-semibold aria-pressed:bg-ink aria-pressed:text-bg"
  >
    {children}
  </button>
)

function QuoteSheet({ quote: { book, highlight, text: quote }, onClose }: { quote: Quote; onClose: () => void }) {
  const text = strings.highlights
  const [colour, setColour] = useState(cardColorOf(highlight.color))
  const [problem, setProblem] = useState('')
  const [background, ink] = CARD_COLORS[colour]!

  async function share() {
    try {
      const { title, author } = book
      await saveFile(await drawQuote({ quote, title, author, coverUrl: coverUrl(book), background, ink }))
      setProblem('')
    } catch {
      setProblem(text.shareFailed)
    }
  }

  return (
    <Sheet title={text.card} onClose={onClose}>
      <div
        className="mt-2 flex min-h-70 flex-col justify-between gap-6 rounded-[24px] p-6 shadow-[0_0_0_1px_#8883]"
        style={{ background, color: ink }}
      >
        <blockquote className="max-h-[38dvh] overflow-y-auto font-reading text-2xl leading-snug font-semibold">
          “{quote}”
        </blockquote>
        <div className="flex items-center gap-3.5">
          <BookCover book={book} className="max-w-11" />
          <p className="min-w-0 text-sm">
            <b className="block truncate">{book.title}</b>
            <span className="block truncate">{book.author}</span>
          </p>
        </div>
      </div>
      <div className="my-3 flex justify-center gap-1">
        {CARD_COLORS.map(([dot], n) => (
          <button
            key={dot}
            type="button"
            aria-label={text.cardColor(n + 1)}
            aria-pressed={n === colour}
            className="group grid size-11 place-items-center"
            onClick={() => setColour(n)}
          >
            <span
              className="size-7 rounded-full shadow-[0_0_0_1px_#8886] group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-ink"
              style={{ background: dot }}
            />
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`${primaryButton} flex w-full items-center justify-center gap-2`}
        onClick={() => void share()}
      >
        <Icon name="share" size={20} />
        {text.share}
      </button>
      <p role="status" className="text-sm text-focus not-empty:mt-2">
        {problem}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          className={button}
          onClick={() => {
            updateBookState(book.id, { position: highlight.from })
            goTo(paths.read(book.id))
          }}
        >
          {text.open}
        </button>
        <button
          type="button"
          className={`${button} text-focus`}
          onClick={() => {
            const { highlights } = getBookState(book.id)
            updateBookState(book.id, {
              highlights: setHighlight(highlights, highlight.from, highlight.to, null, 0),
            })
            onClose()
          }}
        >
          {text.remove}
        </button>
      </div>
    </Sheet>
  )
}
