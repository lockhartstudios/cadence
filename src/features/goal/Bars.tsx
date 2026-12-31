import { strings } from '../../strings'

const HEIGHT = 150

interface Bar {
  label: string
  /** Full name, for the tooltip and screen readers. */
  name: string
  minutes: number
  current: boolean
}

/** Minutes per day or month against a goal. Reached ones are in colour, and pass the line. */
export function Bars({ items, goal }: { items: Bar[]; goal: number }) {
  const text = strings.goal
  const most = Math.max(goal, ...items.map(({ minutes }) => minutes))
  const height = (minutes: number) => (minutes / most) * HEIGHT
  return (
    <div className="mt-2">
      <p className="mb-6 text-right text-[13px] text-soft">
        <span aria-hidden className="mr-1.5 inline-block w-5 border-t-2 border-dashed border-soft align-middle" />
        {text.goalLine(strings.duration(goal))}
      </p>
      <div className="relative">
        <span
          aria-hidden
          className="absolute inset-x-0 z-1 border-t-2 border-dashed border-soft/70"
          style={{ top: HEIGHT - height(goal) }}
        />
        <ul className="flex gap-1.5 min-[560px]:gap-4">
          {items.map(({ label, name, minutes, current }, n) => {
            const full = text.day(name, minutes)
            return (
              <li
                key={n}
                title={full}
                aria-label={full}
                aria-current={current ? 'date' : undefined}
                className="flex min-w-0 flex-1 flex-col items-center text-xs text-soft aria-[current]:font-bold aria-[current]:text-ink"
              >
                <span className="flex w-full flex-col items-center justify-end border-b border-line" style={{ height: HEIGHT }}>
                  {minutes > 0 && (
                    <span className="relative z-2 mb-1 rounded bg-page px-0.5 whitespace-nowrap text-ink">
                      {text.short(minutes)}
                    </span>
                  )}
                  <span
                    className={`w-full max-w-9 shrink-0 rounded-t-[4px] ${minutes >= goal ? 'bg-accent' : 'bg-ink/30'}`}
                    style={{ height: height(minutes) }}
                  />
                </span>
                <span className="mt-1.5 max-w-full truncate">{label}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
