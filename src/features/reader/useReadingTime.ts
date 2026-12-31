import { useEffect } from 'react'
import type { ReaderEngine } from '../../core/engine'
import { addReadingTime } from '../../storage/userData'

/** Saved this often, so closing the app loses very little. */
const SAVE_EVERY = 15_000

/** Counts the time words are moving, for the daily goal. */
export function useReadingTime(engine: ReaderEngine): void {
  useEffect(() => {
    let since: number | null = null
    const count = () => {
      if (since === null) return
      const now = performance.now()
      addReadingTime((now - since) / 1000)
      since = now
    }
    const follow = () => {
      const { playing } = engine.getState()
      if (playing) since ??= performance.now()
      else if (since !== null) {
        count()
        since = null
      }
    }
    follow()
    const stop = engine.subscribe(follow)
    const timer = setInterval(count, SAVE_EVERY)
    return () => {
      count()
      stop()
      clearInterval(timer)
    }
  }, [engine])
}
