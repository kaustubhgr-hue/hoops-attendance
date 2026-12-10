import { Link } from 'react-router-dom'
import { turnoutBySession } from '../lib/stats'
import { addDays, localToday, parse } from '../lib/dates'

// Monday to Sunday of the current week. Each day with a session shows its turnout.
export default function WeekStrip({ sessions, attendance, from, linkTo }) {
  const today = localToday()
  const byDate = new Map()
  for (const t of turnoutBySession(sessions.filter((s) => s.date >= from && s.date <= addDays(from, 6)), attendance)) {
    if (!byDate.has(t.session.date)) byDate.set(t.session.date, t)
  }
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => {
        const t = byDate.get(d)
        const isToday = d === today
        const head = (
          <div className="text-[13px] font-semibold text-muted">
            {parse(d).toLocaleDateString(undefined, { weekday: 'short' })}
            <b className="tnum block text-xl text-chalk">{parse(d).getDate()}</b>
          </div>
        )
        if (!t) {
          return (
            <div key={d} className={`flex min-h-[92px] flex-col justify-between rounded-xl border border-dashed p-2 sm:min-h-[112px] sm:p-2.5 ${isToday ? 'border-solid border-leather' : 'border-line'}`}>
              {head}
              <div className="hidden text-xs text-muted sm:block">{isToday ? 'Today' : d < today ? 'Rest day' : ''}</div>
            </div>
          )
        }
        const match = t.session.type === 'match'
        return (
          <Link key={d} to={linkTo(d)} aria-label={`${parse(d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}, ${t.session.type}, ${t.attended} of ${t.total} came`}
            className={`flex min-h-[92px] flex-col justify-between gap-2.5 rounded-xl border bg-panel p-2 hover:bg-raised sm:min-h-[112px] sm:p-2.5 ${isToday ? 'border-leather' : 'border-transparent'}`}>
            {head}
            <div>
              <div className="display tnum text-[22px] sm:text-3xl">{t.pct ?? '–'}{t.pct === null ? '' : '%'}</div>
              <div className={`hidden text-xs sm:block ${match ? 'font-semibold text-leather' : 'text-muted'}`}>{match ? 'Match' : 'Practice'}, {t.attended}/{t.total}</div>
            </div>
            <span className="relative block h-1.5 overflow-hidden rounded-full bg-line">
              <span className={`absolute inset-y-0 left-0 rounded-full ${match ? 'bg-leather' : 'bg-chalk'}`} style={{ width: `${t.pct ?? 0}%` }} />
            </span>
          </Link>
        )
      })}
    </div>
  )
}
