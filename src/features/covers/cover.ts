import { useEffect, useState } from 'react'
import { catalogBook, type CatalogBook } from '../../catalog/books'
import type { BookMeta } from '../../storage/library'
import { CLASSICS, coverSvg, designArt, generatedArt, type Art } from './art'

/** A book in the library, or a classic that is not there yet. */
export type AnyBook = Pick<BookMeta, 'title' | 'author'> & Partial<Pick<BookMeta, 'cover' | 'catalogId' | 'design' | 'photo'>>

export const asAnyBook = ({ id, title, author }: CatalogBook): AnyBook => ({ title, author, catalogId: id })

/** Its image, if it has one: the reader's own, or the one that came with the book. */
const imageOf = ({ cover, design, photo }: AnyBook) => (design === 'photo' ? photo : design ? '' : cover) || ''

const artOf = (book: AnyBook): Art =>
  (book.design && book.design !== 'photo' && designArt(book.design, book.title, book.author)) ||
  (catalogBook(book.catalogId) && CLASSICS[book.catalogId!]) || generatedArt(book.title, book.author)

const drawn = new Map<string, string>()

/** Address of the image: the book's own cover, the drawing of a classic, or one made from the title. */
export function coverUrl(book: AnyBook): string {
  const image = imageOf(book)
  if (image) return image
  const key = `${book.design ?? ''}\n${book.catalogId ?? ''}\n${book.title}\n${book.author}`
  let url = drawn.get(key)
  if (!url) {
    url = `data:image/svg+xml,${encodeURIComponent(coverSvg(artOf(book)))}`
    drawn.set(key, url)
  }
  return url
}

type Rgb = [number, number, number]

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((v) => (v <= 10 ? v / 3294 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Darkens a colour until white text reads well on it (contrast of 5 or more). */
export function forWhiteText(rgb: Rgb): string {
  let colour = rgb
  while (1.05 / (luminance(colour) + 0.05) < 5) colour = colour.map((v) => v * 0.93) as Rgb
  return `rgb(${colour.map(Math.round).join(' ')})`
}

const fromHex = (hex: string): Rgb => {
  const full = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16)) as Rgb
}

const tones = new Map<string, string>()
const NEUTRAL = 'rgb(58 58 60)'

/** Average colour of a photo or scanned cover. */
async function toneOf(url: string): Promise<string> {
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 8
  const context = canvas.getContext('2d')!
  context.drawImage(image, 0, 0, 8, 8)
  const { data } = context.getImageData(0, 0, 8, 8)
  const sum = [0, 0, 0]
  for (let i = 0; i < data.length; i += 4) for (const c of [0, 1, 2]) sum[c]! += data[i + c]!
  return forWhiteText(sum.map((v) => v / 64) as Rgb)
}

/** Colour of the cover, dark enough to put white text over it. */
export function useCoverTone(book: AnyBook): string {
  const cover = imageOf(book)
  const [, setLoaded] = useState(0)
  useEffect(() => {
    if (!cover || tones.has(cover)) return
    let closed = false
    toneOf(cover)
      .catch(() => NEUTRAL)
      .then((tone) => {
        tones.set(cover, tone)
        if (!closed) setLoaded((n) => n + 1)
      })
    return () => {
      closed = true
    }
  }, [cover])
  return cover ? (tones.get(cover) ?? NEUTRAL) : forWhiteText(fromHex(artOf(book).ground))
}
