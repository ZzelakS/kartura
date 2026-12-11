import { useMemo, useState } from 'react'
import { bookingHours } from '../../shared/bookingHours'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const pad = (value: number) => String(value).padStart(2, '0')
const key = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`

interface CalendarProps {
  value: string
  onChange: (date: string) => void
  /** First bookable date, YYYY-MM-DD. */
  min: string
  /** How many months ahead can be browsed. */
  monthsAhead?: number
  disabled?: boolean
}

/** A month view. Days the house is closed, and days already past, cannot be chosen. */
export function Calendar({ value, onChange, min, monthsAhead = 12, disabled = false }: CalendarProps) {
  const [minY, minM] = min.split('-').map(Number)
  const [cursor, setCursor] = useState({ y: minY, m: minM - 1 })
  const offset = (cursor.y - minY) * 12 + (cursor.m - (minM - 1))

  const cells = useMemo(() => {
    const first = new Date(Date.UTC(cursor.y, cursor.m, 1)).getUTCDay()
    const days = new Date(Date.UTC(cursor.y, cursor.m + 1, 0)).getUTCDate()
    return [...Array.from({ length: first }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)]
  }, [cursor])

  const title = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(cursor.y, cursor.m, 1)))
  const step = (by: number) => setCursor(({ y, m }) => { const d = new Date(Date.UTC(y, m + by, 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() } })

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <p className="display text-[1.4rem]" aria-live="polite">{title}</p>
        <div className="flex gap-5 text-sm">
          <button type="button" onClick={() => step(-1)} disabled={disabled || offset <= 0} className="link link-quiet disabled:opacity-30">Previous</button>
          <button type="button" onClick={() => step(1)} disabled={disabled || offset >= monthsAhead} className="link link-quiet disabled:opacity-30">Next</button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-mocha" aria-hidden="true">
        {WEEKDAYS.map((day) => <span key={day} className="py-2">{day}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1" role="grid" aria-label={title}>
        {cells.map((day, index) => {
          if (day === null) return <span key={`blank-${index}`} />
          const date = key(cursor.y, cursor.m, day)
          const open = Boolean(bookingHours(date)) && date >= min
          const selected = date === value
          return (
            <button
              key={date}
              type="button"
              role="gridcell"
              aria-selected={selected}
              aria-label={new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)) + (open ? '' : ', unavailable')}
              disabled={disabled || !open}
              onClick={() => onChange(date)}
              className={`mx-auto flex h-11 w-11 items-center justify-center text-[0.95rem] tabular-nums transition-[background-color,color,border-color] duration-500 ease-silk ${selected ? 'bg-ink text-paper' : open ? 'border border-transparent hover:border-ink/40' : 'text-ink/25'} ${date === min && !selected ? 'underline decoration-brass decoration-1 underline-offset-4' : ''}`}
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
