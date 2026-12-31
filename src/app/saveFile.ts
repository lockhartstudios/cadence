const cancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'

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
