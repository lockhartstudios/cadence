import { strings } from '../strings'
import { setNotice } from './library'

const cancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'

/** Opens the phone's share menu with the address of the app, or copies it. */
export async function shareApp(): Promise<void> {
  const url = new URL(import.meta.env.BASE_URL, location.origin).href
  try {
    if (navigator.share) return await navigator.share({ title: strings.appName, text: strings.share.text, url })
    await navigator.clipboard.writeText(url)
    setNotice(strings.share.copied)
  } catch (error) {
    if (!cancelled(error)) setNotice(url) // at least it can be copied by hand
  }
}

/**
 * On a phone, opens the share menu ("Save to Files"): iPhone apps on the home screen have no
 * downloads. On a computer, downloads the file.
 */
export async function saveFile(file: File): Promise<void> {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (error) {
      if (cancelled(error)) return
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
