import { registerSW } from 'virtual:pwa-register'
import { create } from 'zustand'

/** Whether a newer version is downloaded and waiting for the reader's permission. */
export const useUpdate = create<{ ready: boolean }>(() => ({ ready: false }))

let update: ((reload?: boolean) => Promise<void>) | undefined

/** Saves the app on the phone, to open without a connection, and looks for new versions. */
export function watchForUpdates(): void {
  update = registerSW({
    onNeedRefresh: () => useUpdate.setState({ ready: true }),
    onRegisteredSW: (_url, registration) => {
      // iPhone keeps home screen apps open for days, so also look when the reader comes back.
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) registration?.update().catch(() => {}) // no connection: next time
      })
    },
  })
}

export const applyUpdate = (): void => void update?.(true)
