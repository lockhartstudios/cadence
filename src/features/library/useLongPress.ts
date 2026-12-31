import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'

const HOLD = 450
/** A finger is never perfectly still; further than this it is scrolling. */
const SLACK = 10

/** Handlers for an element that does something else when held. A right click counts too. */
export function useLongPress(onHold: (element: HTMLElement) => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const from = useRef({ x: 0, y: 0 })
  const held = useRef(false)
  const cancel = () => clearTimeout(timer.current)
  useEffect(() => cancel, [])

  const hold = (element: HTMLElement) => {
    cancel()
    if (held.current) return
    held.current = true
    onHold(element)
  }
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      held.current = false
      cancel()
      if (event.button) return
      from.current = { x: event.clientX, y: event.clientY }
      const element = event.currentTarget
      timer.current = setTimeout(() => hold(element), HOLD)
    },
    onPointerMove: ({ clientX, clientY }: PointerEvent) => {
      if (Math.hypot(clientX - from.current.x, clientY - from.current.y) > SLACK) cancel()
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onContextMenu: (event: MouseEvent<HTMLElement>) => {
      event.preventDefault()
      hold(event.currentTarget)
    },
    // Letting go would also open the link.
    onClickCapture: (event: MouseEvent) => {
      if (!held.current) return
      held.current = false
      event.preventDefault()
      event.stopPropagation()
    },
  }
}
