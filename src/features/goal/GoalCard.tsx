import { dayKey, minutesOn, weekOf } from '../../core/days'
import { paths } from '../../app/route'
import { Icon } from '../../components/Icon'
import { card } from '../../components/styles'
import { minutesIn } from '../../core/goals'
import { useUserData } from '../../storage/userData'
import { language, strings } from '../../strings'

const TALLEST = 48

/** Minutes read today and this week. A missed day is just a short bar. */
export function GoalCard() {
  const days = useUserData((data) => data.days)
  const { goal, goalWeek } = useUserData((data) => data.settings)
  const text = strings.goal
  const today = new Date()
  const done = minutesOn(days, today)
  const week = weekOf(today).map((date) => ({ date, minutes: minutesOn(days, date) }))
  const most = Math.max(goal, ...week.map(({ minutes }) => minutes))
  return (
    <section className={`${card} relative flex items-center gap-5 rounded-[24px]`}>
      <div className="shrink-0">
        <h2 className="mb-2 text-[17px] font-bold tracking-tight">{text.title}</h2>
        <svg viewBox="0 0 120 120" className="size-29" role="img" aria-label={text.summary(done, goal)}>
          <circle cx="60" cy="60" r="51" fill="none" stroke="var(--line)" strokeWidth="10" />
          {done > 0 && (
            <circle
              cx="60"
              cy="60"
              r="51"
              pathLength="100"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${Math.min(100, (done / goal) * 100)} 100`}
              transform="rotate(-90 60 60)"
            />
          )}
          <text x="60" y="65" textAnchor="middle" fontSize="30" fontWeight="700" fill="var(--ink)">
            {done}
          </text>
          <text x="60" y="83" textAnchor="middle" fontSize="12" fill="var(--soft)">
            {text.of(goal)}
          </text>
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] text-soft">{text.week}</h3>
          {/* The link covers the whole card. */}
          <a
            href={paths.goals}
            className="flex items-center text-[15px] font-semibold text-accent after:absolute after:inset-0 after:rounded-[24px]"
          >
            {text.all}
            <Icon name="next" size={16} />
          </a>
        </div>
        <p className="text-[15px] font-semibold">
          {strings.duration(minutesIn(days, weekOf(today)))}{' '}
          <span className="font-normal text-soft">{text.ofTime(strings.duration(goalWeek))}</span>
        </p>
        <ul className="mt-2 grid h-22 grid-cols-7 items-end gap-1.5">
          {week.map(({ date, minutes }) => (
            <li
              key={dayKey(date)}
              className="text-center text-xs text-soft aria-[current]:font-bold aria-[current]:text-ink"
              aria-current={dayKey(date) === dayKey(today) ? 'date' : undefined}
              aria-label={text.day(date.toLocaleDateString(language, { weekday: 'long' }), minutes)}
            >
              <span
                className={`mb-1 block rounded-[5px] ${minutes >= goal ? 'bg-accent' : 'bg-ink/25'}`}
                style={{ height: 4 + (minutes / most) * TALLEST }}
              />
              <span aria-hidden>{date.toLocaleDateString(language, { weekday: 'narrow' })}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
