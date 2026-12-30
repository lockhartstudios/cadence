import { useEffect } from 'react'

/**
 * Keeps the screen on while `active`. The reader touches nothing while reading, so the phone
 * would dim it. If the phone does not allow it (or is saving battery), reading goes on the same.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let over = false
    let lock: WakeLockSentinel | undefined
    navigator.wakeLock.request('screen').then(
      (granted) => {
        if (over) void granted.release()
        else lock = granted
      },
      () => {},
    )
    return () => {
      over = true
      void lock?.release()
    }
  }, [active])
}
