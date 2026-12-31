import { CATALOG } from '../../catalog/books'
import { paths } from '../../app/route'
import { primaryButton } from '../../components/styles'
import { strings } from '../../strings'
import { ClassicShelf } from './Shelf'

/** The first thing a new reader sees: how to bring books, and some to begin with. */
export function EmptyLibrary() {
  return (
    <>
      <p className="mb-5 text-soft">{strings.library.empty}</p>
      <ClassicShelf books={CATALOG.slice(0, 6)} />
      <a href={paths.discover} className={`${primaryButton} mt-2 flex items-center justify-center min-[900px]:max-w-80`}>
        {strings.library.browse}
      </a>
    </>
  )
}
