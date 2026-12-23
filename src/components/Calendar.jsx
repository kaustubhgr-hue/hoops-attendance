import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import { DayRing, StatusTick, TypeKey } from './ui'
import { STATUSES, STATUS_LABEL } from '../lib/stats'
import { iso, localToday, parse } from '../lib/dates'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Month grid. Each day shows its sessions as a turnout bar; tap a day to see who came.
export default function Calendar({ players, sessions, attendance, admin = false, highlightId, initialDate }) {
  const start = initialDate ?? sessions[0]?.date ?? localToday()
  const [month, setMonth] = useState(start.slice(0, 7))
  const [picked, setPicked] = useState(start)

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
  const shift = (n) => setMonth(iso(new Date(first.getFullYear(), first.getMonth() + n, 1)).slice(0, 7))
  const today = localToday()
  const monthCount = sessions.filter((s) => s.date.startsWith(month)).length

  return (
    <div className="grid gap-x-12 gap-y-6 min-[1080px]:grid-cols-[minmax(0,1fr)_360px]">
      <section className="min-w-0">
        <div className="mb-4 flex items-center">
          <div className="mr-auto">
            <h2 className="text-xl font-semibold tracking-[-0.015em]">{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
            <p className="text-[15px] text-muted">{monthCount} session{monthCount === 1 ? '' : 's'}</p>
          </div>
          <button className="btn-icon" aria-label="Previous month" onClick={() => shift(-1)}><Icon name="left" /></button>
          <button className="btn-icon -mr-2" aria-label="Next month" onClick={() => shift(1)}><Icon name="right" /></button>
        </div>
        <div className="grid grid-cols-7 gap-y-1 lg:gap-y-3">
          {WEEKDAYS.map((d) => <div key={d} className="pb-1 text-center text-xs font-medium text-muted">{d}</div>)}
          {cells.map((d, i) => {
            if (!d) return <span key={'x' + i} />
            const list = byDate.get(d) ?? []
            const on = d === picked
            return (
              <button key={d} onClick={() => setPicked(d)} aria-pressed={on}
                aria-label={`${parse(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}, ${list.length ? list.map((s) => s.type).join(' and ') : 'no session'}`}
                className="grid min-h-[52px] place-items-center rounded-xl lg:min-h-16">
                <span className={`rounded-full transition-shadow ${on ? 'ring-2 ring-chalk ring-offset-[3px] ring-offset-court' : ''}`}>
                  <DayRing day={Number(d.slice(8))} selected={on} today={d === today}
                    sessions={list.map((s) => ({ type: s.type, pct: (turnout(s) ?? 0) * 100 }))} />
                </span>
              </button>
            )
          })}
        </div>
        <div className="mt-4"><TypeKey><span>The ring is turnout.</span></TypeKey></div>
      </section>

      <DayPanel date={picked} sessions={byDate.get(picked) ?? []} players={players} attendance={attendance} admin={admin} highlightId={highlightId} />
    </div>
  )
}

function DayPanel({ date, sessions, players, attendance, admin, highlightId }) {
  const name = (id) => players.find((p) => p.id === id)?.name ?? 'Removed player'
  const future = date > localToday()
  return (
    <section className="card min-w-0 self-start" aria-live="polite">
      <h3 className="text-lg font-semibold tracking-[-0.01em]">{parse(date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
      {!sessions.length && <p className="mt-1.5 text-muted">{future ? 'Nothing marked yet.' : 'No session this day.'}</p>}
      {sessions.map((s) => {
        const marks = attendance.filter((a) => a.session_id === s.id)
        const groups = STATUSES.map((st) => [st, marks.filter((a) => a.status === st).map((a) => a.player_id).sort((a, b) => name(a).localeCompare(name(b)))])
        const counted = marks.filter((a) => a.status !== 'excused')
        const came = counted.filter((a) => a.status !== 'absent').length
        return (
          <div key={s.id} className="mt-3.5 border-t border-line pt-3.5">
            <div className="flex items-center gap-2.5">
              <i className={`h-2.5 w-2.5 rounded-full ${s.type === 'match' ? 'bg-leather' : 'bg-jersey'}`} /><b className="font-semibold capitalize">{s.type}</b>
              <span className="text-muted">{came} of {counted.length} came</span>
              {admin && <Link className="btn-ghost btn-sm ml-auto" to={`/admin/mark?date=${s.date}&type=${s.type}`}>Edit</Link>}
            </div>
            {s.notes && <p className="text-sm text-muted">{s.notes}</p>}
            <dl>
              {groups.filter(([, ids]) => ids.length).map(([st, ids]) => (
                <div key={st} className="mt-3.5">
                  <dt className="flex items-center gap-2 text-sm font-medium text-muted"><StatusTick status={st} className="h-3.5 items-center" />{STATUS_LABEL[st]} <span className="tnum">{ids.length}</span></dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {ids.map((id) => (
                      <span key={id} className={`rounded-lg px-2.5 py-1 text-sm font-medium ${id === highlightId ? 'bg-chalk text-court' : 'bg-raised'}`}>{name(id)}</span>
                    ))}
                  </dd>
                </div>
              ))}
              {!marks.length && <p className="mt-2 text-sm text-muted">No marks saved for this session.</p>}
            </dl>
          </div>
        )
      })}
      {admin && !sessions.length && !future && <Link className="btn-ghost mt-3.5 w-full" to={`/admin/mark?date=${date}`}>Mark this day</Link>}
    </section>
  )
}
