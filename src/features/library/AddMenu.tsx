import { useCallback, useState } from 'react'
import { importFiles, importText } from '../../app/importBooks'
import { Icon } from '../../components/Icon'
import { Menu, menuItem } from '../../components/Menu'
import { Sheet } from '../../components/Sheet'
import { iconButton, primaryButton } from '../../components/styles'
import { strings } from '../../strings'

const TYPES = '.epub,.pdf,.txt,application/epub+zip,application/pdf,text/plain'
const canPickFolder = 'webkitdirectory' in HTMLInputElement.prototype

export function AddMenu() {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const [pasting, setPasting] = useState(false)
  const [text, setText] = useState('')
  const close = useCallback(() => setAnchor(null), [])

  function pick(input: HTMLInputElement, fromFolder: boolean) {
    const files = [...(input.files ?? [])]
    input.value = '' // so the same file can be picked again
    close()
    if (files.length) void importFiles(files, fromFolder)
  }

  const hiddenInput = 'absolute inset-0 size-full cursor-pointer opacity-0'
  const option = `${menuItem} focus-within:outline-2 focus-within:outline-accent`
  return (
    <>
      <button
        type="button"
        aria-label={strings.add.menu}
        aria-expanded={!!anchor}
        className={iconButton}
        onClick={(event) => setAnchor(event.currentTarget.getBoundingClientRect())}
      >
        <Icon name="plus" size={28} />
      </button>
      {anchor && (
        <Menu anchor={anchor} label={strings.add.menu} onClose={close}>
          <label className={`${option} text-ink`}>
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
            <label className={`${option} text-ink`}>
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
            className={`${menuItem} text-ink`}
            onClick={() => {
              close()
              setPasting(true)
            }}
          >
            {strings.add.paste}
          </button>
        </Menu>
      )}
      {pasting && (
        <Sheet title={strings.add.paste} onClose={() => setPasting(false)}>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (!text.trim()) return
              setPasting(false)
              setText('')
              void importText(text.trim())
            }}
          >
            <textarea
              rows={8}
              autoFocus
              aria-label={strings.add.pasteLabel}
              className="mb-4 block w-full rounded-2xl bg-raised p-4 text-[17px]"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <button className={`${primaryButton} w-full`}>{strings.add.pasteDone}</button>
          </form>
        </Sheet>
      )}
    </>
  )
}
