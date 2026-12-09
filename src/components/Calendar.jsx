import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import { StatusTick } from './ui'
import { STATUSES, STATUS_LABEL, STATUS_VAR } from '../lib/stats'
import { iso, localToday, parse } from '../lib/dates'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Month grid. Each day shows its sessions as a turnout bar; tap a day to see who came.
export default function Calendar({ players, sessions, attendance, admin = false, highlightId }) {
  const latest = sessions[0]?.date ?? localToday()
  const [month, setMonth] = useState(latest.slice(0, 7))
  const [picked, setPicked] = useState(latest)

  const byDate = useMemo(() => {
    const m = new Map()
    for (const s of sessions) m.set(s.date, [...(m.get(s.date) ?? []), s])
    return m
  }, [sessions])

  const turnout = (s) => {
    const marks = attendance.filter((a) => a.session_id === s.id && a.status !== 'excused')
    return marks.length ? marks.filter((a) => a.status !== 'absent').length / marks.length : null
  }

  const first = parse(month + '-01')
  const lead = (first.getDay() + 6) % 7
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => iso(new Date(first.getFullYear(), first.getMonth(), i + 1)))]
  const shift = (n) => { const d = new Date(first.getFullYear(), first.getMonth() + n, 1); setMonth(iso(d).slice(0, 7)) }
  const today = localToday()
  const monthSessions = sessions.filter((s) => s.date.startsWith(month))

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <section className="card min-w-0">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="display mr-auto text-2xl tracking-wide">{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <span className="mr-2 text-sm text-muted">{monthSessions.length} session{monthSessions.length === 1 ? '' : 's'}</span>
          <button className="btn-ghost min-h-9 px-2" aria-label="Previous month" onClick={() => shift(-1)}><Icon name="chevron" className="h-4 w-4 rotate-90" /></button>
          <button className="btn-ghost min-h-9 px-2" aria-label="Next month" onClick={() => shift(1)}><Icon name="chevron" className="h-4 w-4 -rotate-90" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">
          {WEEKDAYS.map((d) => <div key={d} className="pb-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={'x' + i} />
            const list = byDate.get(d) ?? []
            const on = d === picked
            return (
              <button key={d} onClick={() => setPicked(d)} aria-pressed={on}
                aria-label={`${parse(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}, ${list.length ? list.map((s) => s.type).join(' and ') : 'no session'}`}
                className={`relative flex aspect-square min-h-11 flex-col items-start justify-between rounded-md border p-1.5 text-left sm:aspect-[5/4] ${
                  on ? 'border-chalk bg-raised' : list.length ? 'border-line bg-court hover:border-muted' : 'border-transparent hover:border-line'}`}>
                <span className={`tnum text-sm ${d === today ? 'font-bold text-leather' : list.length ? 'text-chalk' : 'text-muted'}`}>{Number(d.slice(8))}</span>
                <span className="flex w-full flex-col gap-[3px]">
                  {list.map((s) => {
                    const t = turnout(s)
                    return (
                      <span key={s.id} className="relative block h-[5px] w-full overflow-hidden rounded-full bg-line">
                        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(t ?? 0) * 100}%`, background: s.type === 'match' ? 'var(--color-leather)' : 'var(--color-chalk)' }} />
                      </span>
                    )
                  })}
                </span>
              </button>
            )
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          <span className="flex items-center gap-2"><span className="h-[5px] w-6 rounded-full bg-chalk" />Practice</span>
          <span className="flex items-center gap-2"><span className="h-[5px] w-6 rounded-full bg-leather" />Match</span>
          <span>Bar length is turnout</span>
        </div>
      </section>

      <DayPanel date={picked} sessions={byDate.get(picked) ?? []} players={players} attendance={attendance} admin={admin} highlightId={highlightId} />
    </div>
  )
}

function DayPanel({ date, sessions, players, attendance, admin, highlightId }) {
  const name = (id) => players.find((p) => p.id === id)?.name ?? 'Removed player'
  const title = parse(date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
  const future = date > localToday()

  return (
    <section className="card min-w-0 self-start" aria-live="polite">
      <h2 className="text-lg font-semibold">{title}</h2>
      {!sessions.length && (
        <p className="mt-1 text-muted">{future ? 'Nothing marked yet.' : 'No session this day.'}</p>
      )}
      {sessions.map((s) => {
        const marks = attendance.filter((a) => a.session_id === s.id)
        const groups = STATUSES.map((st) => [st, marks.filter((a) => a.status === st).map((a) => a.player_id)
          .sort((a, b) => name(a).localeCompare(name(b)))])
        const counted = marks.filter((a) => a.status !== 'excused')
        const came = counted.filter((a) => a.status !== 'absent').length
        return (
          <div key={s.id} className="mt-4 border-t border-line pt-4 first-of-type:mt-3">
            <div className="flex items-baseline gap-2">
              <span className={`font-semibold capitalize ${s.type === 'match' ? 'text-leather' : ''}`}>{s.type}</span>
              <span className="text-sm text-muted">{came} of {counted.length} came</span>
              {admin && <Link className="ml-auto text-sm font-semibold text-leather hover:underline" to={`/admin/mark?date=${s.date}&type=${s.type}`}>Edit</Link>}
            </div>
            {s.notes && <p className="text-sm text-muted">{s.notes}</p>}
            <dl className="mt-3 space-y-3">
              {groups.filter(([, ids]) => ids.length).map(([st, ids]) => (
                <div key={st}>
                  <dt className="flex items-center gap-2 text-sm text-muted"><StatusTick status={st} />{STATUS_LABEL[st]} <span className="tnum">{ids.length}</span></dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {ids.map((id) => (
                      <span key={id} className={`rounded border px-2 py-0.5 text-sm ${id === highlightId ? 'font-semibold text-chalk' : 'text-chalk/90'}`}
                        style={{ borderColor: `color-mix(in srgb, ${STATUS_VAR[st]} 45%, transparent)` }}>{name(id)}</span>
                    ))}
                  </dd>
                </div>
              ))}
              {!marks.length && <p className="text-sm text-muted">No marks saved for this session.</p>}
            </dl>
          </div>
        )
      })}
      {admin && !sessions.length && !future && (
        <Link className="btn-ghost mt-4 w-full" to={`/admin/mark?date=${date}`}>Mark this day</Link>
      )}
    </section>
  )
}
