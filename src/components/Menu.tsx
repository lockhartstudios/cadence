import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useDismiss } from './useDismiss'

const GAP = 6
const EDGE = 12

interface Props {
  /** The menu opens next to this place of the screen. */
  anchor: DOMRect
  label: string
  onClose: () => void
  children: ReactNode
}

/** A floating menu, under its button or over it when there is no room. */
export function Menu({ anchor, label, onClose, children }: Props) {
  const box = useDismiss(true, onClose)
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const menu = panel.current!
    const { offsetWidth: width, offsetHeight: height } = menu
    const below = anchor.bottom + GAP
    const top = below + height < innerHeight - EDGE ? below : Math.max(EDGE, anchor.top - GAP - height)
    menu.style.top = `${top}px`
    menu.style.left = `${Math.max(EDGE, Math.min(anchor.right - width, innerWidth - width - EDGE))}px`
    menu.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true })
  }, [anchor])

  // It is attached to the screen, not to the page.
  useEffect(() => {
    addEventListener('scroll', onClose, { passive: true })
    return () => removeEventListener('scroll', onClose)
  }, [onClose])

  return (
    <div ref={box}>
      {/* Takes the tap that closes the menu, so it does not also press what is behind. */}
      <div aria-hidden className="fixed inset-0 z-40" onClick={onClose} />
      <div
      ref={panel}
      role="group"
      aria-label={label}
      className="glass appear fixed z-50 flex w-60 flex-col divide-y divide-line rounded-[18px] px-4 text-left text-[16px]"
    >
      {children}
      </div>
    </div>
  )
}

export const menuItem = 'relative flex min-h-12 w-full items-center text-left'
