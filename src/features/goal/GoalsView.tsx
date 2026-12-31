import { useState } from 'react'
import { useLibrary } from '../../app/library'
import { paths } from '../../app/route'
import { Icon } from '../../components/Icon'
import { Page, Section } from '../../components/Page'
import { Segmented } from '../../components/Segmented'
import { Sheet } from '../../components/Sheet'
import { Slider } from '../../components/Slider'
import { card, iconButton } from '../../components/styles'
import { dayKey, minutesOn, type Days } from '../../core/days'
import { daysOf, finishedIn, minutesIn, paceOf, perDay, PERIODS, type Pace, type Period } from '../../core/goals'
import { GOAL, GOAL_MONTH, GOAL_WEEK, GOAL_YEAR } from '../../core/settings'
import { updateSettings, useUserData } from '../../storage/userData'
import { language, strings } from '../../strings'
import { BookShelf } from '../library/Shelf'
import { Bars } from './Bars'

/** Goals for the day, week, month and year, and how the reading went. */
export function GoalsView() {
  const text = strings.goal
  const [editing, setEditing] = useState(false)
  return (
    <Page
      view="goals"
      title={text.all}
      parent={paths.home}
      actions={
        <button type="button" aria-label={text.edit} className={iconButton} onClick={() => setEditing(true)}>
          <Icon name="settings" />
        </button>
      }
    >
      <Cards />
      <History />
      {editing && <GoalsSheet onClose={() => setEditing(false)} />}
    </Page>
  )
}

function Cards() {
  const text = strings.goal
  const { days, finished, settings } = useUserData()
  const { duration } = strings
  const today = new Date()
  const time = (name: 'day' | 'week' | 'month', goal: number) => {
    const dates = name === 'day' ? [today] : daysOf(name, today)
    const done = minutesIn(days, dates)
    const pace = paceOf(done, goal, dates, today)
    const more = name === 'day' ? text.left(duration(goal - done)) : text.perDay(perDay(done, goal, dates, today))
    return (
      <GoalProgress
        name={text.names[name]}
        done={done}
        goal={goal}
        value={done ? duration(done) : text.short(0)}
        of={text.ofTime(duration(goal))}
        pace={pace}
        more={more}
      />
    )
  }
  const books = finishedIn(finished, today.getFullYear()).length
  return (
    <ul className="mb-8 grid grid-cols-2 gap-3 min-[1100px]:grid-cols-4">
      {time('day', settings.goal)}
      {time('week', settings.goalWeek)}
      {time('month', settings.goalMonth)}
      <GoalProgress
        name={text.names.year}
        done={books}
        goal={settings.goalYear}
        value={`${books}`}
        of={text.ofBooks(settings.goalYear)}
        pace={paceOf(books, settings.goalYear, daysOf('year', today), today)}
        more={text.left(text.books(settings.goalYear - books))}
      />
    </ul>
  )
}

interface GoalProgressProps {
  name: string
  done: number
  goal: number
  value: string
  of: string
  pace: Pace
  /** What is missing; hidden once the goal is reached. */
  more: string
}

const GoalProgress = ({ name, done, goal, value, of, pace, more }: GoalProgressProps) => (
  <li className={card}>
    <h2 className="text-[15px] font-semibold">{name}</h2>
    <p className="mt-2 text-[26px] leading-none font-bold tracking-tight">{value}</p>
    <p className="mt-1 text-[13px] text-soft">{of}</p>
    <div aria-hidden className="my-3 h-1.5 overflow-hidden rounded-full bg-line">
      <div
        className={`h-full rounded-full ${pace === 'reached' ? 'bg-go' : 'bg-accent'}`}
        style={{ width: `${Math.min(100, (done / goal) * 100)}%` }}
      />
    </div>
    <p className="flex items-center gap-1 text-[13px] font-semibold">
      {pace === 'reached' && <Icon name="check" size={16} />}
      {strings.goal.pace[pace]}
    </p>
    {pace !== 'reached' && <p className="text-[13px] text-soft">{more}</p>}
  </li>
)

function History() {
  const text = strings.goal
  const { days, finished, settings } = useUserData()
  const books = useLibrary((library) => library.books)
  const [period, setPeriod] = useState<Period>('week')
  const [back, setBack] = useState(0)
  const today = new Date()
  const dates = daysOf(period, today, back)
  const first = dates[0]!
  const past = dates.filter((date) => dayKey(date) <= dayKey(today))
  const met = past.filter((date) => minutesOn(days, date) >= settings.goal).length
  const read = finishedIn(finished, first.getFullYear())
  return (
    <>
      <Section title={text.history}>
        <div className={card}>
          <Segmented
            label={text.history}
            value={period}
            options={PERIODS.map((value) => ({ value, label: text.periods[value] }))}
            onChange={(value) => {
              setPeriod(value)
              setBack(0)
            }}
          />
          <div className="mt-3 flex items-center justify-between">
            <button type="button" aria-label={text.earlier} className={iconButton} onClick={() => setBack(back + 1)}>
              <Icon name="back" size={20} />
            </button>
            <h3 aria-live="polite" className="text-center font-semibold">
              {title(period, dates)}
            </h3>
            <button
              type="button"
              aria-label={text.later}
              disabled={!back}
              className={`${iconButton} disabled:opacity-30`}
              onClick={() => setBack(back - 1)}
            >
              <Icon name="next" size={20} />
            </button>
          </div>
          {period === 'month' ? (
            <Calendar dates={dates} days={days} goal={settings.goal} today={today} />
          ) : (
            <Bars
              goal={period === 'week' ? settings.goal : settings.goalMonth}
              items={(period === 'week' ? dates.map((date) => [date]) : byMonth(dates)).map((group) => ({
                label: group[0]!.toLocaleDateString(language, period === 'week' ? { weekday: 'short' } : { month: 'narrow' }),
                name: group[0]!.toLocaleDateString(language, period === 'week' ? { weekday: 'long' } : { month: 'long' }),
                minutes: minutesIn(days, group),
                current: group.some((date) => dayKey(date) === dayKey(today)),
              }))}
            />
          )}
          <p className="mt-4 text-center text-sm text-soft">
            {text.total(strings.duration(minutesIn(days, dates)))} · {text.daysMet(met, past.length)}
          </p>
        </div>
      </Section>
      <Section title={text.finished(read.length, first.getFullYear())}>
        {read.length ? (
          <BookShelf books={(books ?? []).filter((book) => read.some(({ id }) => id === book.id))} />
        ) : (
          <p className="text-soft">{text.noneFinished}</p>
        )}
      </Section>
    </>
  )
}

function title(period: Period, dates: Date[]): string {
  const first = dates[0]!
  if (period === 'year') return String(first.getFullYear())
  if (period === 'month') return first.toLocaleDateString(language, { month: 'long', year: 'numeric' })
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric' }).formatRange(
    first,
    dates.at(-1)!,
  )
}

const byMonth = (dates: Date[]): Date[][] =>
  Array.from({ length: 12 }, (_, month) => dates.filter((date) => date.getMonth() === month))

/** A month at a glance: the closer to the goal, the stronger the colour. */
function Calendar({ dates, days, goal, today }: { dates: Date[]; days: Days; goal: number; today: Date }) {
  const empty = (dates[0]!.getDay() + 6) % 7
  return (
    <ol className="mx-auto mt-3 grid max-w-120 grid-cols-7 gap-1.5 text-center">
      {daysOf('week', today).map((date) => (
        <li key={dayKey(date)} aria-hidden className="text-xs text-soft">
          {date.toLocaleDateString(language, { weekday: 'narrow' })}
        </li>
      ))}
      {dates.map((date, n) => {
        const minutes = minutesOn(days, date)
        const name = strings.goal.day(date.toLocaleDateString(language, { day: 'numeric', month: 'long' }), minutes)
        const met = minutes >= goal
        const strength = Math.round(15 + (minutes / goal) * 40)
        return (
          <li
            key={dayKey(date)}
            title={name}
            aria-label={name}
            aria-current={dayKey(date) === dayKey(today) ? 'date' : undefined}
            className={`grid aspect-square place-items-center rounded-[10px] text-sm aria-[current]:outline-2 aria-[current]:outline-ink ${met ? 'font-bold text-on-accent' : dayKey(date) > dayKey(today) ? 'text-soft' : ''}`}
            style={{
              gridColumnStart: n ? undefined : empty + 1,
              background: met
                ? 'var(--accent)'
                : minutes
                  ? `color-mix(in srgb, var(--accent) ${strength}%, var(--page))`
                  : 'var(--raised)',
            }}
          >
            {date.getDate()}
          </li>
        )
      })}
    </ol>
  )
}

function GoalsSheet({ onClose }: { onClose: () => void }) {
  const text = strings.goal
  const { goal, goalWeek, goalMonth, goalYear } = useUserData((data) => data.settings)
  const { duration } = strings
  return (
    <Sheet title={text.edit} onClose={onClose}>
      <div className="divide-y divide-line">
        <Slider name={text.targets.day} text={duration(goal)} value={goal} range={GOAL} onChange={(goal) => updateSettings({ goal })} />
        <Slider name={text.targets.week} text={duration(goalWeek)} value={goalWeek} range={GOAL_WEEK} onChange={(goalWeek) => updateSettings({ goalWeek })} />
        <Slider name={text.targets.month} text={duration(goalMonth)} value={goalMonth} range={GOAL_MONTH} onChange={(goalMonth) => updateSettings({ goalMonth })} />
        <Slider name={text.targets.year} text={text.books(goalYear)} value={goalYear} range={GOAL_YEAR} onChange={(goalYear) => updateSettings({ goalYear })} />
      </div>
    </Sheet>
  )
}
