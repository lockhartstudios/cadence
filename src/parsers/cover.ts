const WIDTH = 240

/** First candidate the browser can draw, reduced to a small JPEG. Empty if none works. */
export async function makeCover(candidates: Blob[]): Promise<string> {
  for (const blob of candidates) {
    try {
      const image = await createImageBitmap(blob)
      const canvas = document.createElement('canvas')
      canvas.width = WIDTH
      canvas.height = Math.round((WIDTH * image.height) / image.width)
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
      image.close()
      return canvas.toDataURL('image/jpeg', 0.8)
    } catch {
      // Damaged or unsupported image: try the next one.
    }
  }
  return ''
}
