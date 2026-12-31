import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { strings } from '../strings'
import { Icon } from './Icon'
import { NightLight } from './NightLight'
import { iconButton } from './styles'

const CLOSE_AFTER = 90

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  /** Leaves what is behind in full view, to see changes on it. */
  clear?: boolean
}

/** A panel that comes up from the bottom. Closes with ✕, a tap outside, Escape or by dragging it down. */
export function Sheet({ title, onClose, children, clear }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const dragFrom = useRef<number | null>(null)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    // The browser picks the first button; only a text box should start with the focus.
    if (document.activeElement?.tagName === 'BUTTON') element.focus()
    return () => element.close()
  }, [])

  const close = () => dialog.current!.close()
  const dragged = (event: PointerEvent) =>
    dragFrom.current === null ? 0 : Math.max(0, event.clientY - dragFrom.current)
  function endDrag(event: PointerEvent) {
    const far = dragged(event) > CLOSE_AFTER
    dragFrom.current = null
    dialog.current!.style.translate = ''
    dialog.current!.style.transition = ''
    if (far) close()
  }

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label={title}
      data-clear={clear || undefined}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && close()}
      className="sheet mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-130 overflow-hidden outline-none rounded-t-[28px] bg-page p-0 text-ink shadow-[0_-8px_40px_#0006] min-[900px]:mb-6 min-[900px]:rounded-[28px]"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <header
          className="relative flex shrink-0 touch-none items-center justify-between gap-3 pt-4 pr-3 pl-5"
          onPointerDown={(event) => {
            if ((event.target as Element).closest('button')) return
            dragFrom.current = event.clientY
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={(event) => {
            if (dragFrom.current === null) return
            dialog.current!.style.transition = 'none'
            dialog.current!.style.translate = `0 ${dragged(event)}px`
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <span aria-hidden className="absolute top-2 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-ink/25" />
          <h2 className="truncate text-xl font-bold tracking-tight">{title}</h2>
          <button type="button" aria-label={strings.close} className={`${iconButton} text-soft`} onClick={close}>
            <Icon name="close" size={22} />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-2 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]">
          {children}
        </div>
      </div>
      <NightLight className="absolute inset-0 z-10" />
    </dialog>
  )
}
