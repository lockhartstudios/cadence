import { useEffect, useRef, useState } from 'react'
import { Nav } from '../../components/Nav'
import { Notices } from '../../components/Notices'
import { button, iconButton, primaryButton } from '../../components/styles'
import type { ReaderEngine } from '../../core/engine'
import { WPM } from '../../core/settings'
import { getBookState, updateSettings, useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { HighlightsList } from '../highlights/HighlightsList'
import { SettingsPanel } from '../settings/SettingsPanel'
import { BookText } from './BookText'
import { ChapterProgress, PositionSlider, TimeLeft } from './Progress'
import { Stage } from './Stage'
import { useEngine } from './useEngine'

const text = strings.reader

/**
 * Two looks for the same screen: with every control, and full screen while reading. Pausing
 * stays in full screen until the reader leaves it.
 */
export function Reader({ engine, bookId, title }: { engine: ReaderEngine; bookId: string; title: string }) {
  const settings = useUserData((data) => data.settings)
  const playing = useEngine(engine, (e) => e.getState().playing)
  const [full, setFull] = useState(false)
  const [textOpen, setTextOpen] = useState(false)
  const [listOpen, setListOpen] = useState(false)

  useEffect(() => engine.setPace(settings), [engine, settings])

  // Starting to read, from any button or key, opens the full screen.
  const { follow } = settings
  useEffect(() => {
    let was = engine.getState().playing
    return engine.subscribe(() => {
      const now = engine.getState().playing
      if (now && !was) {
        setFull(true)
        setTextOpen(follow)
      }
      was = now
    })
  }, [engine, follow])

  useEffect(() => {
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

  function exit() {
    engine.pause()
    setFull(false)
    setTextOpen(false)
  }

  function pickWord(word: number) {
    engine.jump(word)
    if (!full) setTextOpen(false)
  }

  const stageHeight = full ? (textOpen ? 'h-[30dvh]' : 'h-[65dvh]') : 'h-44'
  return (
    <>
      <main
        className={
          full
            ? 'mx-auto flex h-dvh max-w-160 flex-col px-4 pt-16 pb-[calc(env(safe-area-inset-bottom,0px)+0.6rem)]'
            : 'mx-auto max-w-160 p-4 pb-24'
        }
      >
        {!full && (
          <>
            <header className="relative mb-1 flex items-center justify-between">
              <h1 className="text-[1.3rem] font-bold">{strings.appName}</h1>
              <Tools
                onHighlights={() => setListOpen(true)}
                onRestored={() => engine.seek(getBookState(bookId).position)}
              />
            </header>
            <p className="mb-3 text-soft">{title}</p>
            <Notices />
            <ChapterSelect
              engine={engine}
              onChange={(chapter) => {
                engine.goToChapter(chapter)
                setTextOpen(false)
              }}
            />
          </>
        )}
        <Stage engine={engine} className={`shrink-0 ${stageHeight}`} />
        {full ? (
          <SpeedBar wpm={settings.wpm} />
        ) : (
          <>
            <PositionSlider engine={engine} />
            <TimeLeft engine={engine} />
            <button type="button" className={`${primaryButton} my-2.5 w-full`} onClick={() => engine.toggle()}>
              {playing ? text.pause : text.play}
            </button>
            <button
              type="button"
              className={`${button} mb-2.5 block`}
              aria-expanded={textOpen}
              onClick={() => {
                engine.pause()
                setTextOpen(!textOpen)
              }}
            >
              {text.pickWord}
            </button>
          </>
        )}
        {textOpen && (
          <BookText
            engine={engine}
            bookId={bookId}
            onPick={pickWord}
            className={full ? 'mt-4 min-h-0 flex-1' : 'max-h-72'}
          />
        )}
        {full ? (
          <div className="mt-auto pt-3">
            <ChapterProgress engine={engine} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-soft">{text.hint}</p>
        )}
      </main>
      {full && !playing && (
        <button
          type="button"
          aria-label={text.exit}
          className={`${iconButton} fixed top-[calc(env(safe-area-inset-top,0px)+0.5rem)] right-3 z-20 border border-line`}
          onClick={exit}
        >
          ✕
        </button>
      )}
      {!full && <Nav view="reading" />}
      {listOpen && (
        <HighlightsList
          bookId={bookId}
          title={title}
          book={engine.book}
          onClose={() => setListOpen(false)}
          onOpen={(word) => {
            engine.seek(word)
            setListOpen(false)
            setTextOpen(true)
          }}
        />
      )}
    </>
  )
}

function Tools({ onHighlights, onRestored }: { onHighlights: () => void; onRestored: () => void }) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!settingsOpen) return
    const closeOutside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setSettingsOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [settingsOpen])

  return (
    <div ref={box} className="flex" onKeyDown={(event) => event.key === 'Escape' && setSettingsOpen(false)}>
      <button type="button" aria-label={strings.highlights.title} className={iconButton} onClick={onHighlights}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden>
          <path d="M14 4l6 6-9 9H5v-6zM4 22h16" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={strings.settings.title}
        aria-expanded={settingsOpen}
        className={`${iconButton} text-2xl`}
        onClick={() => setSettingsOpen(!settingsOpen)}
      >
        {'⚙\uFE0E'}
      </button>
      {settingsOpen && <SettingsPanel onRestored={onRestored} />}
    </div>
  )
}

function ChapterSelect({ engine, onChange }: { engine: ReaderEngine; onChange: (chapter: number) => void }) {
  const chapter = useEngine(engine, (e) => e.getState().chapter)
  return (
    <select
      aria-label={text.chapter}
      className="mb-2.5 block w-full rounded-lg border border-line bg-bg px-3 py-2"
      value={chapter}
      onChange={(event) => onChange(Number(event.target.value))}
    >
      {engine.book.chapters.map(({ title, depth = 0 }, n) => (
        <option key={n} value={n}>
          {'\u00a0\u00a0'.repeat(depth) + title}
        </option>
      ))}
    </select>
  )
}

function SpeedBar({ wpm }: { wpm: number }) {
  const change = (step: number) => updateSettings({ wpm: wpm + step })
  return (
    <div className="mt-3 flex items-center justify-between">
      <button type="button" className={button} onClick={() => change(-WPM.step)}>
        {text.slower}
      </button>
      <b>{text.wpm(wpm)}</b>
      <button type="button" className={button} onClick={() => change(WPM.step)}>
        {text.faster}
      </button>
    </div>
  )
}
