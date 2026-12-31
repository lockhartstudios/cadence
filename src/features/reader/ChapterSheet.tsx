import { useEffect, useRef } from 'react'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import type { ReaderEngine } from '../../core/engine'
import { strings } from '../../strings'
import { TimeLeft } from './Progress'
import { useEngine } from './useEngine'

export function ChapterSheet({ engine, onClose }: { engine: ReaderEngine; onClose: () => void }) {
  const current = useEngine(engine, (e) => e.getState().chapter)
  const here = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    here.current?.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <Sheet title={strings.reader.chapters} onClose={onClose}>
      <TimeLeft engine={engine} />
      <ul className="mt-2 divide-y divide-line">
        {engine.book.chapters.map(({ title, depth = 0 }, n) => (
          <li key={n}>
            <button
              ref={n === current ? here : undefined}
              type="button"
              aria-current={n === current || undefined}
              className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left aria-[current]:font-semibold aria-[current]:text-accent"
              style={{ paddingLeft: depth * 16 }}
              onClick={() => {
                engine.goToChapter(n)
                onClose()
              }}
            >
              <span className="min-w-0 flex-1">{title}</span>
              {n === current && <Icon name="check" size={20} />}
              <span className="shrink-0 text-[13px] font-normal text-soft">
                {strings.duration(Math.round(engine.chapterTime(n) / 60000))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
