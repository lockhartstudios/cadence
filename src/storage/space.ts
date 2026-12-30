const LOW_SPACE = 20 * 1024 * 1024

export interface Space {
  /** Bytes the browser still lets the app use; null if it does not say. */
  free: number | null
  low: boolean
  /** The browser promised not to delete the books on its own. */
  protected: boolean
}

/** Asks the browser not to delete the books when the phone runs low on space. */
export async function protectStorage(): Promise<boolean> {
  try {
    return (await navigator.storage.persisted()) || (await navigator.storage.persist())
  } catch {
    return false
  }
}

export async function checkSpace(): Promise<Space> {
  try {
    const { quota, usage } = await navigator.storage.estimate()
    const free = quota === undefined ? null : Math.max(0, quota - (usage ?? 0))
    return {
      free,
      low: free !== null && free < LOW_SPACE,
      protected: await navigator.storage.persisted(),
    }
  } catch {
    return { free: null, low: false, protected: false }
  }
}
