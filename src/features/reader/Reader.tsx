import { useEffect, useLayoutEffect, useState } from 'react'
import { paths } from '../../app/route'
import { Icon } from '../../components/Icon'
import { Notices } from '../../components/Notices'
import { BackButton } from '../../components/Page'
import { iconButton, primaryButton } from '../../components/styles'
import type { ReaderEngine } from '../../core/engine'
import { WPM } from '../../core/settings'
import { getBookState, updateSettings, useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { AppearanceSheet } from '../settings/AppearanceSheet'
import { SettingsSheet } from '../settings/SettingsSheet'
import { BookText } from './BookText'
import { ChapterSheet } from './ChapterSheet'
import { PagedText } from './PagedText'
import { BookPercent, ChapterNav } from './Progress'
import { Stage } from './Stage'
import { useEngine } from './useEngine'
import { useReadingTime } from './useReadingTime'
import { useWakeLock } from './useWakeLock'
import { useWide } from './useWide'

/** How long the percentage of the book stays after a tap. */
const PEEK = 2200

/**
 * One quiet screen: the word, and around it controls that fade while reading. The text of the book
 * can be shown under the word, to follow it and highlight, or take the whole page.
 */
export function Reader({ engine, bookId, title }: { engine: ReaderEngine; bookId: string; title: string }) {
  const text = strings.reader
  const settings = useUserData((data) => data.settings)
  const playing = useEngine(engine, (e) => e.getState().playing)
  const chapter = useEngine(engine, (e) => e.book.chapters[e.getState().chapter]!.title)
  const [sheet, setSheet] = useState<'chapters' | 'appearance' | 'settings' | null>(null)
  const [fullPage, setFullPage] = useState(false)
  const [taps, setTaps] = useState(0)
  const { follow, wpm } = settings
  const textOpen = follow || fullPage
  const Text = useWide() ? PagedText : BookText

  useEffect(() => engine.setPace(settings), [engine, settings])
  useWakeLock(playing)
  useReadingTime(engine)

  // Reading happens word by word, so starting it leaves the full page.
  useEffect(
    () =>
      engine.subscribe(() => {
        if (engine.getState().playing) setFullPage(false)
      }),
    [engine],
  )

  useEffect(() => {
    if (!taps) return
    const timer = setTimeout(() => setTaps(0), PEEK)
    return () => clearTimeout(timer)
  }, [taps])

  // Before the screen is painted: a key pressed as soon as the word appears must not be lost.
  useLayoutEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const control = (event.target as Element).closest?.('input, textarea, select, button, a, dialog')
      if (event.code !== 'Space' || control) return
      event.preventDefault()
      engine.toggle()
    }
    const onHide = () => document.hidden && engine.pause()
    document.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [engine])

  function openSheet(name: typeof sheet) {
    engine.pause()
    setSheet(name)
  }

  const quiet = `transition-opacity duration-500 ${playing ? 'opacity-35' : ''}`
  return (
    <div
      data-theme={settings.nightLight ? 'night' : settings.theme}
      className="fixed inset-0 z-10 flex flex-col bg-bg px-(--gutter) pt-[env(safe-area-inset-top,0px)] pb-[max(env(safe-area-inset-bottom,0px),0.9rem)] text-ink"
    >
      {/* The clock of the iPhone is always white, also over a light theme. */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[env(safe-area-inset-top,0px)] bg-black" />
      <main className="mx-auto flex min-h-0 w-full max-w-170 flex-1 flex-col wide:max-w-none wide:px-5">
        <header className={`-mx-2.5 flex shrink-0 items-center pt-1 ${quiet}`}>
          <BackButton parent={paths.library} />
          <button
            type="button"
            className="min-h-11 min-w-0 flex-1 px-1 text-center leading-tight"
            onClick={() => openSheet('chapters')}
          >
            <span className="sr-only">{text.chapter}: </span>
            <span className="block truncate text-[15px] font-semibold">{chapter}</span>
            <span className="block truncate text-xs text-soft">{title}</span>
          </button>
          <a href={paths.highlights(bookId)} aria-label={strings.highlights.title} className={iconButton}>
            <Icon name="highlights" size={22} />
          </a>
          <button
            type="button"
            aria-label={strings.settings.appearance}
            className={`${iconButton} text-[19px] font-semibold`}
            onClick={() => openSheet('appearance')}
          >
            Aa
          </button>
        </header>
        {!playing && (
          <div className="mt-2 shrink-0">
            <Notices />
          </div>
        )}

        {!fullPage && (
          <div className={`relative min-h-24 ${textOpen ? 'h-[24dvh] shrink-0 wide:h-[44dvh]' : 'flex-1'}`}>
            <Stage
              engine={engine}
              className="size-full"
              onTap={() => {
                engine.toggle()
                setTaps(taps + 1)
              }}
            />
            {!!taps && <BookPercent key={taps} engine={engine} />}
          </div>
        )}
        {textOpen && (
          <div className="relative min-h-0 flex-1">
            <Text
              engine={engine}
              bookId={bookId}
              onPick={(word) => engine.jump(word)}
              className={`size-full ${fullPage ? 'px-1 text-[19px] leading-relaxed [--paper:var(--bg)]' : 'rounded-[20px] bg-page text-[17px] [--paper:var(--page)]'}`}
            />
            <button
              type="button"
              aria-label={fullPage ? text.shrinkText : text.expandText}
              className={`${iconButton} glass absolute right-2 bottom-2`}
              onClick={() => {
                engine.pause()
                setFullPage(!fullPage)
              }}
            >
              <Icon name={fullPage ? 'shrink' : 'expand'} size={20} />
            </button>
          </div>
        )}

        <footer className={`shrink-0 pt-2.5 wide:flex wide:flex-row-reverse wide:items-center wide:gap-7 ${quiet}`}>
          <ChapterNav engine={engine} onList={() => openSheet('chapters')} />
          {/* A phone on its side has no room for the speed. */}
          <label
            className={`flex items-center [@media(max-height:460px)]:hidden wide:mt-0 wide:flex-1 wide:flex-row wide:gap-4 ${textOpen ? 'gap-4' : 'mt-3 flex-col'}`}
          >
            <span className="shrink-0">
              <b className={textOpen ? 'text-[17px]' : 'text-[28px] tracking-tight'}>{wpm}</b>{' '}
              <span className="text-sm text-soft">{text.wpm}</span>
            </span>
            <input
              type="range"
              aria-label={text.speed}
              className="h-11 w-full"
              {...WPM}
              value={wpm}
              onChange={(event) => updateSettings({ wpm: Number(event.target.value) })}
            />
          </label>
          <div className="mt-2 flex items-center gap-3 wide:mt-0 wide:w-75">
            <button
              type="button"
              aria-pressed={textOpen}
              aria-label={textOpen ? text.hideText : text.showText}
              className="grid size-12 shrink-0 place-items-center rounded-full bg-page aria-pressed:bg-ink/20 aria-pressed:text-accent"
              onClick={() => {
                updateSettings({ follow: !textOpen })
                setFullPage(false)
              }}
            >
              <Icon name="text" />
            </button>
            <button
              type="button"
              className={`${primaryButton} flex flex-1 items-center justify-center gap-2`}
              onClick={() => engine.toggle()}
            >
              <Icon name={playing ? 'pause' : 'play'} size={20} />
              {playing ? text.pause : text.play}
            </button>
          </div>
        </footer>
      </main>

      {sheet === 'chapters' && <ChapterSheet engine={engine} onClose={() => setSheet(null)} />}
      {sheet === 'appearance' && (
        <AppearanceSheet onClose={() => setSheet(null)} onMore={() => setSheet('settings')} />
      )}
      {sheet === 'settings' && (
        <SettingsSheet
          onClose={() => setSheet(null)}
          onRestored={() => engine.seek(getBookState(bookId).position)}
        />
      )}
    </div>
  )
}
