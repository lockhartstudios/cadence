import { paths, type Route } from '../app/route'
import { strings } from '../strings'
import { useUserData } from '../storage/userData'
import { lastOpened } from '../features/library/recent'

export function Nav({ view }: { view: Route['view'] }) {
  const last = useUserData((data) => lastOpened(data.books))
  const items = [
    { view: 'home', label: strings.nav.home, href: paths.home },
    { view: 'library', label: strings.nav.library, href: paths.library },
    { view: 'reading', label: strings.nav.reading, href: last ? paths.read(last) : paths.library },
    { view: 'search', label: strings.nav.search, href: paths.search },
  ] as const
  return (
    <nav
      aria-label={strings.nav.label}
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-page p-1.5 pb-[calc(env(safe-area-inset-bottom,0px)+0.4rem)] text-sm"
    >
      {items.map((item) => (
        <a
          key={item.view}
          href={item.href}
          aria-current={item.view === view ? 'page' : undefined}
          className="flex min-h-11 flex-1 items-center justify-center aria-[current]:font-semibold aria-[current]:text-accent"
        >
          {item.label}
        </a>
      ))}
    </nav>
  )
}
