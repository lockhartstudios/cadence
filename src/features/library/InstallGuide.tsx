import { useState } from 'react'
import { isInstalled, isIos, isSafari } from '../../app/device'
import { button } from '../../components/styles'
import { strings } from '../../strings'

const DISMISSED = 'cadence:install-guide'

function wanted(): boolean {
  try {
    return isIos() && !isInstalled() && localStorage.getItem(DISMISSED) !== 'dismissed'
  } catch {
    return false
  }
}

/** iPhone has no install button, so explain the steps, before any book is added. */
export function InstallGuide({ hasBooks }: { hasBooks: boolean }) {
  const text = strings.install
  const [open, setOpen] = useState(wanted)
  if (!open) return null

  function dismiss() {
    setOpen(false)
    try {
      localStorage.setItem(DISMISSED, 'dismissed')
    } catch {
      // It will be shown again next time.
    }
  }

  return (
    <section aria-label={text.title} className="mb-6 rounded-[20px] bg-page p-4">
      <h2 className="text-[17px] font-bold tracking-tight">{text.title}</h2>
      <p className="my-2 text-[15px]">{isSafari() ? text.safari : text.otherBrowser}</p>
      <p className="mb-3 text-sm text-soft">{hasBooks ? text.hasBooks : text.first}</p>
      <button type="button" className={button} onClick={dismiss}>
        {text.dismiss}
      </button>
    </section>
  )
}
