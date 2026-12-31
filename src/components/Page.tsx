import type { ReactNode } from 'react'
import { goBack, type Route } from '../app/route'
import { strings } from '../strings'
import { Icon } from './Icon'
import { Nav } from './Nav'
import { Notices } from './Notices'
import { iconButton } from './styles'

interface Props {
  view: Route['view']
  title: string
  /** Buttons at the right of the title. */
  actions?: ReactNode
  /** Shows a back button, which goes here when there is nothing behind. */
  parent?: string
  children: ReactNode
}

/** Everything but the reader: large title, content and navigation. */
export function Page({ view, title, actions, parent, children }: Props) {
  return (
    <>
      <main className="appear mx-auto max-w-160 px-(--gutter) pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] pb-[calc(env(safe-area-inset-bottom,0px)+7rem)] min-[900px]:mr-0 min-[900px]:ml-55 min-[900px]:max-w-none min-[900px]:pt-8 min-[900px]:[--gutter:2.5rem]">
        {parent && <BackButton parent={parent} className="-ml-3" />}
        <header className="mb-4 flex min-h-11 items-center justify-between gap-2">
          <h1 className="min-w-0 text-[34px] leading-tight font-bold tracking-tight wrap-anywhere">{title}</h1>
          <div className="-mr-2 flex items-center text-accent">{actions}</div>
        </header>
        <Notices />
        {children}
      </main>
      <Nav view={view} />
    </>
  )
}

export const BackButton = ({ parent, className = '' }: { parent: string; className?: string }) => (
  <button type="button" aria-label={strings.back} className={`${iconButton} ${className}`} onClick={() => goBack(parent)}>
    <Icon name="back" />
  </button>
)

export function Section({ title, link, children }: { title: string; link?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-7">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[21px] font-bold tracking-tight">{title}</h2>
        {link}
      </div>
      {children}
    </section>
  )
}
