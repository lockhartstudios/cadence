import { paths, type Route } from '../app/route'
import { strings } from '../strings'
import { Icon } from './Icon'

/** Floating bar on a phone, side bar on a computer. */
export function Nav({ view }: { view: Route['view'] }) {
  const { nav } = strings
  const item = (name: 'home' | 'discover' | 'library' | 'search' | 'highlights', path: string, className: string) => (
    <a href={path} aria-current={name === view ? 'page' : undefined} className={className}>
      <Icon name={name} size={23} />
      <span>{nav[name]}</span>
    </a>
  )
  const tab =
    'flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold aria-[current]:bg-ink/12 aria-[current]:text-accent ' +
    'min-[900px]:min-h-11 min-[900px]:flex-none min-[900px]:flex-row min-[900px]:justify-start min-[900px]:gap-3 min-[900px]:rounded-xl min-[900px]:px-3 min-[900px]:text-[15px] min-[900px]:font-medium'
  return (
    <nav
      aria-label={nav.label}
      className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-110 gap-2.5 px-4 pb-[max(env(safe-area-inset-bottom,0px),0.9rem)] min-[900px]:inset-y-0 min-[900px]:left-0 min-[900px]:mx-0 min-[900px]:w-55 min-[900px]:flex-col min-[900px]:gap-0.5 min-[900px]:bg-page min-[900px]:p-3"
    >
      <span aria-hidden className="hidden px-3 pt-4 pb-3 text-xl font-bold tracking-tight min-[900px]:block">
        {strings.appName}
      </span>
      <div className="glass flex h-15 flex-1 rounded-full p-1 min-[900px]:contents">
        {item('home', paths.home, tab)}
        {item('discover', paths.discover, tab)}
        {item('library', paths.library, tab)}
      </div>
      {item(
        'search',
        paths.search,
        `glass max-[899px]:size-15 max-[899px]:flex-none max-[899px]:[&>span]:sr-only min-[900px]:bg-none min-[900px]:shadow-none min-[900px]:backdrop-filter-none min-[900px]:[&:not([aria-current])]:bg-transparent ${tab}`,
      )}
      {item('highlights', paths.highlights(), `max-[899px]:hidden ${tab}`)}
    </nav>
  )
}
