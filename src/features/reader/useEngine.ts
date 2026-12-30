import { useSyncExternalStore } from 'react'
import type { ReaderEngine } from '../../core/engine'

/** Redraws only when the selected value changes, not on every word. */
export function useEngine<T extends string | number | boolean>(
  engine: ReaderEngine,
  select: (engine: ReaderEngine) => T,
): T {
  return useSyncExternalStore(engine.subscribe, () => select(engine))
}
