import { useEffect, useState } from 'react'
import { useLibrary } from '../../app/library'
import { paths } from '../../app/route'
import { Page } from '../../components/Page'
import { ReaderEngine } from '../../core/engine'
import { getBook } from '../../storage/library'
import { getBookState, updateBookState, useUserData } from '../../storage/userData'
import { strings } from '../../strings'
import { Reader } from './Reader'

/** Loads the book of the address and prepares its engine. */
export function ReaderView({ id }: { id: string }) {
  const [engine, setEngine] = useState<ReaderEngine | 'loading' | 'missing'>('loading')
  const title = useLibrary((library) => library.books?.find((book) => book.id === id)?.title) ?? ''

  useEffect(() => {
    let current: ReaderEngine | undefined
    let closed = false
    getBook(id).then(
      (book) => {
        if (closed) return
        if (!book) return setEngine('missing')
        const save = (position: number) =>
          updateBookState(id, {
            position,
            chapter: book.chapters.findLast((c) => c.start <= position)?.title ?? '',
            openedAt: Date.now(),
          })
        current = new ReaderEngine(book, useUserData.getState().settings, getBookState(id).position, {
          onPosition: save,
          onFinish: () => updateBookState(id, { finished: true }),
        })
        save(current.getState().index)
        setEngine(current)
      },
      () => !closed && setEngine('missing'),
    )
    return () => {
      closed = true
      current?.pause()
    }
  }, [id])

  if (typeof engine !== 'string') return <Reader engine={engine} bookId={id} title={title} />
  return (
    <Page view="reading" title={title} parent={paths.library}>
      <p>{engine === 'loading' ? strings.loading : strings.reader.notFound}</p>
    </Page>
  )
}
