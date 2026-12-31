import { useUserData } from '../storage/userData'

/**
 * Lets only red light through, for reading at night. Panels are drawn by the browser above the whole
 * page, so each one needs its own.
 */
export function NightLight({ className }: { className: string }) {
  const on = useUserData((data) => data.settings.nightLight)
  if (!on) return null
  return <div aria-hidden data-testid="night-light" className={`pointer-events-none bg-[#ff2a12] mix-blend-multiply ${className}`} />
}
