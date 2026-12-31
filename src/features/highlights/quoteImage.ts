/** Draws a highlight as a picture to send or keep. Everything happens on the phone. */
const WIDTH = 1080
const HEIGHT = 1350
const MARGIN = 96
const FONT = "'Literata Variable', Georgia, serif"
const APP_FONT = '-apple-system, system-ui, sans-serif'

export interface QuoteCard {
  quote: string
  title: string
  author: string
  coverUrl: string
  background: string
  ink: string
}

function cut(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word
    if (line && context.measureText(longer).width > width) {
      lines.push(line)
      line = word
    } else line = longer
  }
  return line ? [...lines, line] : lines
}

export async function drawQuote({ quote, title, author, coverUrl, background, ink }: QuoteCard): Promise<File> {
  await document.fonts.load(`600 72px ${FONT}`, quote)
  const cover = new Image()
  cover.src = coverUrl
  await cover.decode()

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')!
  context.fillStyle = background
  context.fillRect(0, 0, WIDTH, HEIGHT)
  context.fillStyle = ink
  context.textBaseline = 'top'

  const width = WIDTH - 2 * MARGIN
  const coverHeight = 210
  const room = HEIGHT - 3 * MARGIN - coverHeight
  let size = 84
  let lines: string[]
  do {
    context.font = `600 ${size}px ${FONT}`
    lines = cut(context, `“${quote}”`, width)
    size -= 4
  } while (lines.length * (size + 4) * 1.3 > room && size > 32)
  const step = (size + 4) * 1.3
  const fits = Math.floor(room / step)
  if (lines.length > fits) lines = [...lines.slice(0, fits - 1), `${lines[fits - 1]!.replace(/\W*$/, '')}…”`]
  lines.forEach((line, n) => context.fillText(line, MARGIN, MARGIN + n * step))

  const top = HEIGHT - MARGIN - coverHeight
  const coverWidth = Math.min(210, (coverHeight * cover.naturalWidth) / cover.naturalHeight || 140)
  context.drawImage(cover, MARGIN, top, coverWidth, coverHeight)
  const left = MARGIN + coverWidth + 36
  const space = WIDTH - MARGIN - left
  const one = (text: string, y: number) => {
    const [first = '', ...more] = cut(context, text, space - 30)
    context.fillText(more.length ? `${first}…` : first, left, y)
  }
  context.font = `700 40px ${APP_FONT}`
  one(title, top + 58)
  context.font = `400 34px ${APP_FONT}`
  one(author, top + 112)

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) throw new Error('The browser could not make the image')
  return new File([blob], 'cadence-quote.png', { type: 'image/png' })
}
