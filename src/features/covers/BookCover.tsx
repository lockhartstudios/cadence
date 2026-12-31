import { coverUrl, type AnyBook } from './cover'

/** The title is always written next to it, so it says nothing to a screen reader. */
export function BookCover({ book, className = '' }: { book: AnyBook; className?: string }) {
  return (
    <img
      src={coverUrl(book)}
      alt=""
      draggable={false}
      className={`block aspect-2/3 w-full rounded-[5px] object-cover object-top shadow-[0_5px_14px_#0007] ${className}`}
    />
  )
}
