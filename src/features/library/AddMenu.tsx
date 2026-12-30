import { useEffect, useRef, useState } from 'react'
import { importFiles, importText } from '../../app/importBooks'
import { button, iconButton, panel, primaryButton } from '../../components/styles'
import { strings } from '../../strings'

const TYPES = '.epub,.pdf,.txt,application/epub+zip,application/pdf,text/plain'
const canPickFolder = 'webkitdirectory' in HTMLInputElement.prototype

export function AddMenu() {
  const [open, setOpen] = useState(false)
  const [pasting, setPasting] = useState(false)
  const [text, setText] = useState('')
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  function pick(input: HTMLInputElement, fromFolder: boolean) {
    const files = [...(input.files ?? [])]
    input.value = '' // so the same file can be picked again
    setOpen(false)
    if (files.length) void importFiles(files, fromFolder)
  }

  const option = `${button} relative focus-within:outline-2 focus-within:outline-accent`
  const hiddenInput = 'absolute inset-0 size-full cursor-pointer opacity-0'
  return (
    <>
      <div ref={box} className="relative" onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}>
        <button
          type="button"
          aria-label={strings.add.menu}
          aria-expanded={open}
          className={`${iconButton} text-3xl font-light`}
          onClick={() => setOpen(!open)}
        >
          +
        </button>
        {open && (
          <div className={`${panel} absolute right-0 z-30 flex w-40 flex-col gap-1 p-1.5`}>
            <label className={option}>
              {strings.add.books}
              <input
                type="file"
                multiple
                accept={TYPES}
                className={hiddenInput}
                onChange={(event) => pick(event.target, false)}
              />
            </label>
            {canPickFolder && (
              <label className={option}>
                {strings.add.folder}
                <input
                  type="file"
                  ref={(input) => input?.setAttribute('webkitdirectory', '')}
                  className={hiddenInput}
                  onChange={(event) => pick(event.target, true)}
                />
              </label>
            )}
            <button
              type="button"
              className={`${button} text-left`}
              onClick={() => {
                setOpen(false)
                setPasting(!pasting)
              }}
            >
              {strings.add.paste}
            </button>
          </div>
        )}
      </div>
      {pasting && (
        <form
          className="order-last mb-4 basis-full"
          onSubmit={(event) => {
            event.preventDefault()
            if (!text.trim()) return
            setPasting(false)
            setText('')
            void importText(text.trim())
          }}
        >
          <textarea
            rows={5}
            autoFocus
            aria-label={strings.add.pasteLabel}
            className="mb-2 block w-full rounded-lg border border-line bg-page p-3"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button className={primaryButton}>{strings.add.pasteDone}</button>
        </form>
      )}
    </>
  )
}
